import type {
  ChatMessage,
  Identity,
  ResultsResponse,
  ServerEvent,
  SessionInfo,
} from '@/types/experiment'

export type FatalKind = 'not_found' | 'expired'

export interface ExperimentState {
  identity: Identity | null
  bootstrapping: boolean
  session: SessionInfo | null
  messages: ChatMessage[]
  /** Epoch ms when the backend says the current round ends. Display only. */
  roundEndsAt: number | null
  /** Backend-provided discussion duration for the active round (seconds). */
  roundDurationSeconds: number | null
  votedRounds: number[]
  voteProgress: { round: number; votesCast: number; total: number } | null
  results: ResultsResponse | null
  fatal: { kind: FatalKind; message: string } | null
  notice: string | null
}

export const initialState: ExperimentState = {
  identity: null,
  bootstrapping: false,
  session: null,
  messages: [],
  roundEndsAt: null,
  roundDurationSeconds: null,
  votedRounds: [],
  voteProgress: null,
  results: null,
  fatal: null,
  notice: null,
}

export type Action =
  | { type: 'identity_set'; identity: Identity | null }
  | { type: 'bootstrap_started' }
  | { type: 'bootstrap_finished' }
  | { type: 'session_loaded'; session: SessionInfo }
  | { type: 'participants_loaded'; participants: SessionInfo['participants'] }
  | { type: 'server_event'; event: ServerEvent }
  | { type: 'vote_recorded'; round: number }
  | { type: 'results_loaded'; results: ResultsResponse }
  | { type: 'fatal'; kind: FatalKind; message: string }
  | { type: 'notice'; message: string | null }
  | { type: 'drop_message'; id: string }
  | { type: 'reset' }

function mergeMessages(existing: ChatMessage[], incoming: ChatMessage[]) {
  let next = [...existing]
  for (const msg of incoming) {
    if (next.some((m) => m.id === msg.id)) continue
    // Replace optimistic local bubbles when the server/WS echo arrives.
    next = next.filter(
      (m) =>
        !(
          m.id.startsWith('local-') &&
          m.sender === msg.sender &&
          m.message === msg.message
        ),
    )
    next.push(msg)
  }
  return next
}

function applySnapshot(state: ExperimentState, session: SessionInfo): ExperimentState {
  return {
    ...state,
    session,
    messages: session.messages ? mergeMessages([], session.messages) : state.messages,
    roundEndsAt: session.round_ends_at
      ? Date.parse(session.round_ends_at)
      : session.status === 'discussion'
        ? state.roundEndsAt
        : null,
    roundDurationSeconds:
      session.round_duration_seconds ??
      (session.status === 'discussion' ? state.roundDurationSeconds : null),
    votedRounds: Array.from(new Set([...state.votedRounds, ...(session.voted_rounds ?? [])])),
    fatal: session.status === 'expired' ? { kind: 'expired', message: 'This session has expired.' } : null,
  }
}

function patchSession(state: ExperimentState, patch: Partial<SessionInfo>): ExperimentState {
  if (!state.session) return state
  return { ...state, session: { ...state.session, ...patch } }
}

function applyEvent(state: ExperimentState, event: ServerEvent): ExperimentState {
  switch (event.type) {
    case 'session_state':
      return applySnapshot(state, event.payload)

    case 'participant_joined': {
      if (!state.session) return state
      const others = state.session.participants.filter(
        (p) => p.participant_id !== event.payload.participant_id,
      )
      return patchSession(state, {
        participants: [...others, { ...event.payload, connected: event.payload.connected ?? true }],
      })
    }

    case 'participant_left': {
      if (!state.session) return state
      return patchSession(state, {
        participants: state.session.participants.map((p) =>
          p.participant_id === event.payload.participant_id ? { ...p, connected: false } : p,
        ),
      })
    }

    case 'waiting_room_update': {
      if (!state.session) return state
      const nextStatus = event.payload.status
      return patchSession(state, {
        status: nextStatus === 'waiting' ? 'waiting' : nextStatus,
        current_round: event.payload.current_round ?? state.session.current_round,
        human_slots_required:
          event.payload.human_slots_required ?? state.session.human_slots_required,
        human_slots_filled: event.payload.human_slots_filled ?? state.session.human_slots_filled,
      })
    }

    case 'experiment_started':
      return patchSession(state, { status: 'discussion', current_round: event.payload.round })

    case 'round_started': {
      const { round, duration, ends_at } = event.payload
      const next = patchSession(state, { status: 'discussion', current_round: round })
      return {
        ...next,
        messages: state.session?.current_round === round ? state.messages : [],
        roundEndsAt: ends_at ? Date.parse(ends_at) : Date.now() + duration * 1000,
        roundDurationSeconds: duration,
        voteProgress: null,
      }
    }

    case 'timer_update':
      return { ...state, roundEndsAt: Date.now() + event.payload.remaining * 1000 }

    case 'new_message': {
      const { sender, message, timestamp, id } = event.payload
      const chat: ChatMessage = {
        id: id ?? `${sender}-${timestamp ?? Date.now()}-${state.messages.length}`,
        sender,
        message,
        timestamp: timestamp ?? new Date().toISOString(),
      }
      return { ...state, messages: mergeMessages(state.messages, [chat]) }
    }

    case 'round_ended':
      return {
        ...patchSession(state, { status: 'voting', current_round: event.payload.round }),
        roundEndsAt: null,
      }

    case 'vote_status':
      return {
        ...state,
        voteProgress: {
          round: event.payload.round,
          votesCast: event.payload.votes_cast,
          total: event.payload.total,
        },
      }

    case 'results_released':
      return patchSession(state, { status: 'results', current_round: event.payload.round })

    case 'experiment_completed':
      return patchSession(state, { status: 'completed' })

    case 'session_expired':
      return { ...state, fatal: { kind: 'expired', message: 'This session has ended or expired.' } }

    case 'error':
      return { ...state, notice: event.payload.message }

    default:
      return state
  }
}

export function experimentReducer(state: ExperimentState, action: Action): ExperimentState {
  switch (action.type) {
    case 'identity_set':
      // Enter bootstrapping immediately so PhaseGate never flashes a fatal error after join.
      return {
        ...initialState,
        identity: action.identity,
        bootstrapping: action.identity !== null,
      }
    case 'bootstrap_started':
      return { ...state, bootstrapping: true }
    case 'bootstrap_finished':
      return { ...state, bootstrapping: false }
    case 'session_loaded':
      return applySnapshot(state, action.session)
    case 'participants_loaded':
      return state.session
        ? patchSession(state, { participants: action.participants })
        : state
    case 'server_event':
      return applyEvent(state, action.event)
    case 'vote_recorded':
      return state.votedRounds.includes(action.round)
        ? state
        : { ...state, votedRounds: [...state.votedRounds, action.round] }
    case 'results_loaded':
      return { ...state, results: action.results }
    case 'fatal':
      return { ...state, fatal: { kind: action.kind, message: action.message }, bootstrapping: false }
    case 'notice':
      return { ...state, notice: action.message }
    case 'drop_message':
      return { ...state, messages: state.messages.filter((m) => m.id !== action.id) }
    case 'reset':
      return initialState
    default:
      return state
  }
}
