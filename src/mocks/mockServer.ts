/**
 * DEVELOPMENT-ONLY in-browser simulation of the FastAPI backend.
 * Enabled exclusively by VITE_USE_MOCK=true. It implements the same REST and
 * WebSocket contract so the UI can be exercised without a server.
 * Production builds talk to the real backend through services/api.ts and services/websocket.ts.
 */
import { config, PLAYER_SLOTS } from '@/config'
import type {
  ExperimentApi,
} from '@/services/api'
import type { Transport, TransportFactory, TransportHandlers } from '@/services/websocket'
import type {
  ChatMessage,
  ClientEvent,
  JoinResponse,
  ResultsResponse,
  RoundResult,
  ServerEvent,
  SessionInfo,
} from '@/types/experiment'

const TOTAL_ROUNDS = 2
const RESULTS_PAUSE_MS = 9000

const SIMULATED_LINES = [
  'I think whoever takes the role should be comfortable making a call under time pressure.',
  'Could each of us say briefly how we would approach the next task?',
  'I am happy to take the role, but I would also support someone who has a clear plan.',
  'Consistency matters to me. The Decision Maker should explain their reasoning.',
  'I would lean towards the person who has been the most balanced so far.',
  'Good point. I am still undecided between the other two.',
  'Fairness to all three of us seems like the most important criterion.',
  'I can see the argument for that. Let us hear one more view.',
]

class MockError extends Error {
  kind: 'not_found' | 'expired' | 'conflict' | 'invalid' | 'network' | 'server'
  status: number
  constructor(kind: MockError['kind'], message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.status = status
  }
}

interface MockSession {
  info: SessionInfo
  humanId: string
  simulatedIds: string[]
  votes: Record<number, Record<string, string>>
  results: RoundResult[]
  clients: Set<TransportHandlers>
  timers: ReturnType<typeof setTimeout>[]
}

const sessions = new Map<string, MockSession>()

const uid = () => Math.random().toString(36).slice(2, 10)
const rand = (min: number, max: number) => min + Math.random() * (max - min)
const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms))

function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function broadcast(session: MockSession, event: ServerEvent) {
  const data = JSON.stringify(event)
  session.clients.forEach((client) => client.onMessage(data))
}

function schedule(session: MockSession, fn: () => void, ms: number) {
  session.timers.push(setTimeout(fn, ms))
}

function nameOf(session: MockSession, participantId: string) {
  return session.info.participants.find((p) => p.participant_id === participantId)?.display_name ?? ''
}

function postMessage(session: MockSession, sender: string, message: string) {
  const msg: ChatMessage = { id: uid(), sender, message, timestamp: new Date().toISOString() }
  session.info.messages = [...(session.info.messages ?? []), msg]
  broadcast(session, { type: 'new_message', payload: msg })
}

function startRound(session: MockSession, round: number) {
  const durationMs = config.mockRoundSeconds * 1000
  const endsAt = new Date(Date.now() + durationMs).toISOString()
  Object.assign(session.info, {
    status: 'discussion',
    current_round: round,
    round_ends_at: endsAt,
    messages: [],
  })
  if (round === 1) broadcast(session, { type: 'experiment_started', payload: { round } })
  broadcast(session, {
    type: 'round_started',
    payload: { round, duration: config.mockRoundSeconds, ends_at: endsAt },
  })

  const lines = shuffle(SIMULATED_LINES)
  session.simulatedIds.forEach((id, index) => {
    const count = 2
    for (let n = 0; n < count; n++) {
      const at = rand(0.08, 0.85) * durationMs
      const line = lines[(index * count + n) % lines.length]
      schedule(session, () => {
        if (session.info.status === 'discussion' && session.info.current_round === round) {
          postMessage(session, nameOf(session, id), line)
        }
      }, at)
    }
  })

  schedule(session, () => endRound(session, round), durationMs)
}

function endRound(session: MockSession, round: number) {
  Object.assign(session.info, { status: 'voting', round_ends_at: null })
  session.votes[round] = {}
  broadcast(session, { type: 'round_ended', payload: { round } })
  broadcast(session, { type: 'vote_status', payload: { round, votes_cast: 0, total: 3 } })

  session.simulatedIds.forEach((id) => {
    schedule(session, () => {
      const options = session.info.participants.filter((p) => p.participant_id !== id)
      const choice = options[Math.floor(Math.random() * options.length)]
      recordVote(session, round, id, choice.display_name)
    }, rand(1500, 5000))
  })
}

function recordVote(session: MockSession, round: number, voterId: string, votedFor: string) {
  const roundVotes = session.votes[round]
  roundVotes[voterId] = votedFor
  const cast = Object.keys(roundVotes).length
  broadcast(session, { type: 'vote_status', payload: { round, votes_cast: cast, total: 3 } })
  if (cast < 3) return

  const tally: Record<string, number> = Object.fromEntries(PLAYER_SLOTS.map((s) => [s, 0]))
  Object.values(roundVotes).forEach((name) => (tally[name] = (tally[name] ?? 0) + 1))
  const top = Math.max(...Object.values(tally))
  const leaders = Object.keys(tally).filter((name) => tally[name] === top)
  const decisionMaker = leaders[Math.floor(Math.random() * leaders.length)]
  session.results.push({ round, votes: tally, decision_maker: decisionMaker })
  session.info.status = 'results'
  broadcast(session, { type: 'results_released', payload: { round } })

  schedule(session, () => {
    if (round < TOTAL_ROUNDS) {
      startRound(session, round + 1)
    } else {
      session.info.status = 'completed'
      broadcast(session, { type: 'experiment_completed', payload: {} })
    }
  }, RESULTS_PAUSE_MS)
}

function getSessionOrThrow(sessionId: string) {
  const session = sessions.get(sessionId)
  if (!session) {
    throw new MockError('not_found', 'This session no longer exists. The simulated backend resets when the page reloads.', 404)
  }
  return session
}

export const mockApi: Omit<ExperimentApi, 'postMessage' | 'getPublicConfig'> = {
  async join(): Promise<JoinResponse> {
    await delay(500)
    const sessionId = `demo-${uid()}`
    const names = shuffle(PLAYER_SLOTS)
    const humanId = uid()
    const simulatedIds = [uid(), uid()]
    const session: MockSession = {
      info: {
        session_id: sessionId,
        status: 'waiting',
        current_round: 0,
        total_rounds: TOTAL_ROUNDS,
        required_participants: 3,
        human_slots_required: 3,
        human_slots_filled: 1,
        participants: [{ participant_id: humanId, display_name: names[0], connected: true }],
        allow_self_vote: false,
        voted_rounds: [],
        messages: [],
      },
      humanId,
      simulatedIds,
      votes: {},
      results: [],
      clients: new Set(),
      timers: [],
    }
    sessions.set(sessionId, session)

    simulatedIds.forEach((id, index) => {
      schedule(session, () => {
        const participant = { participant_id: id, display_name: names[index + 1], connected: true }
        session.info.participants = [...session.info.participants, participant]
        session.info.human_slots_filled = session.info.participants.length
        broadcast(session, { type: 'participant_joined', payload: participant })
        if (session.info.participants.length === 3) schedule(session, () => startRound(session, 1), 1500)
      }, 2500 + index * 2500)
    })

    return { session_id: sessionId, participant_id: humanId, display_name: names[0] }
  },

  async getSession(sessionId) {
    await delay()
    return structuredClone(getSessionOrThrow(sessionId).info)
  },

  async getParticipants(sessionId) {
    await delay()
    return structuredClone(getSessionOrThrow(sessionId).info.participants)
  },

  async submitVote(sessionId, body) {
    await delay(400)
    const session = getSessionOrThrow(sessionId)
    if (session.info.status !== 'voting' || session.info.current_round !== body.round) {
      throw new MockError('invalid', 'Voting is not open for this round.', 400)
    }
    if (session.votes[body.round]?.[body.participant_id]) {
      throw new MockError('conflict', 'You have already voted in this round.', 409)
    }
    if (!session.info.allow_self_vote && nameOf(session, body.participant_id) === body.voted_for) {
      throw new MockError('invalid', 'You cannot vote for yourself.', 422)
    }
    session.info.voted_rounds = [...(session.info.voted_rounds ?? []), body.round]
    recordVote(session, body.round, body.participant_id, body.voted_for)
    return { accepted: true }
  },

  async getResults(sessionId): Promise<ResultsResponse> {
    await delay()
    const session = getSessionOrThrow(sessionId)
    const last = session.results.at(-1)
    return {
      rounds: structuredClone(session.results),
      final_decision_maker: session.info.status === 'completed' ? last?.decision_maker ?? null : null,
      completed: session.info.status === 'completed',
    }
  },
}

export const mockTransportFactory: TransportFactory = (url, handlers): Transport => {
  const [, sessionId, participantId] = url.match(/\/ws\/([^/]+)\/([^/]+)$/) ?? []
  const session = sessionId ? sessions.get(decodeURIComponent(sessionId)) : undefined
  let closed = false

  setTimeout(() => {
    if (closed) return
    if (!session) {
      handlers.onClose(4404)
      return
    }
    session.clients.add(handlers)
    handlers.onOpen()
    handlers.onMessage(JSON.stringify({ type: 'session_state', payload: structuredClone(session.info) }))
  }, 200)

  return {
    send(data) {
      if (!session || closed) return
      const event = JSON.parse(data) as ClientEvent
      if (event.type === 'send_message' && session.info.status === 'discussion') {
        const sender = nameOf(session, decodeURIComponent(participantId))
        postMessage(session, sender, event.payload.message.slice(0, 500))
        if (Math.random() < 0.6) {
          const responder = session.simulatedIds[Math.floor(Math.random() * 2)]
          const round = session.info.current_round
          schedule(session, () => {
            if (session.info.status === 'discussion' && session.info.current_round === round) {
              postMessage(session, nameOf(session, responder), SIMULATED_LINES[Math.floor(Math.random() * SIMULATED_LINES.length)])
            }
          }, rand(2500, 6000))
        }
      }
    },
    close() {
      closed = true
      session?.clients.delete(handlers)
    },
  }
}
