/**
 * Maps FastAPI wire formats onto the frontend's internal experiment types.
 * Keep UI code on the internal shape; translate only at the service boundary.
 */
import type {
  Participant,
  ResultsResponse,
  RoundResult,
  ServerEvent,
  SessionInfo,
  SessionStatus,
} from '@/types/experiment'

export interface PublicConfig {
  name: string
  participants_per_session: number
  discussion_rounds: number
  round_duration_seconds: number
  voting_enabled: boolean
  reveal_results_after_each_round: boolean
  results_transition_seconds: number
  prevent_self_voting: boolean
  human_slots_required: number
}

const STATUS_MAP: Record<string, SessionStatus> = {
  waiting: 'waiting',
  discussion: 'discussion',
  voting: 'voting',
  results: 'results',
  completed: 'completed',
  expired: 'expired',
  WAITING: 'waiting',
  DISCUSSION: 'discussion',
  VOTING: 'voting',
  RESULTS: 'results',
  COMPLETED: 'completed',
  EXPIRED: 'expired',
}

export function normalizeStatus(value: unknown, fallback: SessionStatus = 'waiting'): SessionStatus {
  if (typeof value !== 'string') return fallback
  return STATUS_MAP[value] ?? fallback
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

function asString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return fallback
}

function asNumber(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : fallback
}

export function normalizeParticipant(raw: unknown): Participant {
  const p = asRecord(raw)
  return {
    participant_id: asString(p.participant_id ?? p.id),
    display_name: asString(p.display_name),
    connected: Boolean(p.connected ?? p.is_connected ?? true),
  }
}

export function normalizeSession(raw: unknown, config?: PublicConfig | null): SessionInfo {
  const s = asRecord(raw)
  const participants = Array.isArray(s.participants)
    ? s.participants.map(normalizeParticipant)
    : []

  const humanRequired = asNumber(
    s.human_slots_required,
    config?.human_slots_required ?? config?.participants_per_session ?? 3,
  )
  const humanFilled = asNumber(s.human_slots_filled, participants.length)

  return {
    session_id: asString(s.session_id ?? s.id),
    status: normalizeStatus(s.status),
    current_round: asNumber(s.current_round),
    total_rounds: asNumber(s.total_rounds, config?.discussion_rounds ?? 2),
    required_participants: asNumber(
      s.required_participants ?? s.participants_per_session,
      config?.participants_per_session ?? 3,
    ),
    human_slots_required: humanRequired,
    human_slots_filled: humanFilled,
    participants,
    round_ends_at: (s.round_ends_at as string | null | undefined) ?? null,
    round_duration_seconds:
      s.round_duration_seconds == null ? null : asNumber(s.round_duration_seconds, 60),
    allow_self_vote:
      typeof s.allow_self_vote === 'boolean'
        ? s.allow_self_vote
        : config
          ? !config.prevent_self_voting
          : false,
    voted_rounds: Array.isArray(s.voted_rounds)
      ? s.voted_rounds.map((n) => asNumber(n)).filter((n) => n > 0)
      : [],
    messages: Array.isArray(s.messages)
      ? s.messages.map((m) => {
          const msg = asRecord(m)
          return {
            id: asString(msg.id, `${msg.sender}-${msg.timestamp}`),
            sender: asString(msg.sender ?? msg.display_name),
            message: asString(msg.message ?? msg.content),
            timestamp: asString(msg.timestamp ?? msg.created_at, new Date().toISOString()),
          }
        })
      : undefined,
  }
}

function normalizeRoundResult(raw: unknown): RoundResult {
  const r = asRecord(raw)
  const votes: Record<string, number> = {}

  if (r.votes && typeof r.votes === 'object' && !Array.isArray(r.votes)) {
    for (const [name, count] of Object.entries(r.votes as Record<string, unknown>)) {
      votes[name] = asNumber(count)
    }
  } else if (Array.isArray(r.vote_counts)) {
    for (const entry of r.vote_counts) {
      const row = asRecord(entry)
      const name = asString(row.display_name)
      if (name) votes[name] = asNumber(row.votes)
    }
  }

  return {
    round: asNumber(r.round ?? r.round_number),
    votes,
    decision_maker: asString(r.decision_maker ?? r.winner_display_name) || null,
  }
}

export function normalizeResults(raw: unknown): ResultsResponse {
  const r = asRecord(raw)
  const status = normalizeStatus(r.status, 'results')
  const rounds = Array.isArray(r.rounds) ? r.rounds.map(normalizeRoundResult) : []
  return {
    rounds,
    final_decision_maker: asString(r.final_decision_maker ?? r.decision_maker_display_name) || null,
    completed: Boolean(r.completed) || status === 'completed',
  }
}

/** Coerce any backend WebSocket payload into the frontend ServerEvent union. */
export function normalizeServerEvent(raw: unknown): ServerEvent | null {
  const event = asRecord(raw)
  const type = asString(event.type)
  const payload = asRecord(event.payload)

  switch (type) {
    case 'session_state':
      return { type: 'session_state', payload: normalizeSession(payload) }

    case 'participant_joined':
      return { type: 'participant_joined', payload: normalizeParticipant(payload) }

    case 'participant_left':
      return {
        type: 'participant_left',
        payload: {
          participant_id: asString(payload.participant_id ?? payload.id),
          display_name: asString(payload.display_name),
        },
      }

    case 'waiting_room_update':
      return {
        type: 'waiting_room_update',
        payload: {
          status: normalizeStatus(payload.status, 'waiting'),
          current_round: asNumber(payload.current_round),
          human_slots_required: asNumber(payload.human_slots_required),
          human_slots_filled: asNumber(payload.human_slots_filled),
        },
      }

    case 'experiment_started':
      return {
        type: 'experiment_started',
        payload: { round: asNumber(payload.round ?? payload.current_round, 1) },
      }

    case 'round_started': {
      const duration = asNumber(payload.duration ?? payload.duration_seconds, 60)
      const endsAt = payload.ends_at ? asString(payload.ends_at) : undefined
      return {
        type: 'round_started',
        payload: {
          round: asNumber(payload.round ?? payload.round_number, 1),
          duration,
          ends_at: endsAt,
        },
      }
    }

    case 'timer_update':
      return {
        type: 'timer_update',
        payload: {
          round: asNumber(payload.round ?? payload.round_number),
          remaining: asNumber(payload.remaining),
        },
      }

    case 'new_message':
      return {
        type: 'new_message',
        payload: {
          id: asString(payload.id) || undefined,
          sender: asString(payload.sender ?? payload.display_name),
          message: asString(payload.message ?? payload.content),
          timestamp: asString(payload.timestamp ?? payload.created_at) || undefined,
        },
      }

    case 'round_ended':
      return {
        type: 'round_ended',
        payload: { round: asNumber(payload.round ?? payload.round_number) },
      }

    case 'voting_started':
      // Backend emits voting_started after round_ended; treat as entering voting.
      return {
        type: 'round_ended',
        payload: { round: asNumber(payload.round ?? payload.round_number) },
      }

    case 'vote_status':
    case 'vote_submitted':
      return {
        type: 'vote_status',
        payload: {
          round: asNumber(payload.round ?? payload.round_number),
          votes_cast: asNumber(payload.votes_cast ?? payload.votes_submitted),
          total: asNumber(payload.total ?? payload.votes_required, 3),
        },
      }

    case 'results_released':
      return {
        type: 'results_released',
        payload: { round: asNumber(payload.round ?? payload.round_number) },
      }

    case 'experiment_completed':
      return { type: 'experiment_completed', payload: {} }

    case 'session_expired':
      return { type: 'session_expired', payload: {} }

    case 'error':
      return { type: 'error', payload: { message: asString(payload.message, 'Unexpected server error.') } }

    default:
      return null
  }
}
