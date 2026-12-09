/**
 * Frontend ↔ backend contract.
 * These mirror the proposed FastAPI schemas; adjust here if the backend differs.
 */

export type SessionStatus =
  | 'waiting'
  | 'discussion'
  | 'voting'
  | 'results'
  | 'completed'
  | 'expired'

export interface Participant {
  participant_id: string
  display_name: string
  connected?: boolean
}

export interface ChatMessage {
  id: string
  sender: string
  message: string
  timestamp: string
}

export interface SessionInfo {
  session_id: string
  status: SessionStatus
  current_round: number
  total_rounds: number
  /** Total player seats (usually 3). Used after the experiment starts. */
  required_participants: number
  /** Human capacity for the waiting room (1–3 depending on config). */
  human_slots_required: number
  /** Humans who have joined so far. */
  human_slots_filled: number
  participants: Participant[]
  /** ISO timestamp at which the current discussion round ends, if running. */
  round_ends_at?: string | null
  /** Backend-configured discussion length for the active round. */
  round_duration_seconds?: number | null
  /** Voting policy published by the backend. Defaults to disallowing self-votes. */
  allow_self_vote?: boolean
  /** Rounds in which the requesting participant has already voted. */
  voted_rounds?: number[]
  /** Optional discussion history for the current round, used after a refresh. */
  messages?: ChatMessage[]
}

export interface JoinRequest {
  session_id?: string
}

export interface JoinResponse {
  session_id: string
  participant_id: string
  display_name: string
}

export interface VoteRequest {
  participant_id: string
  round: number
  voted_for: string
}

export interface VoteResponse {
  accepted: boolean
}

export interface RoundResult {
  round: number
  /** Votes received, keyed by participant display name. */
  votes: Record<string, number>
  decision_maker: string | null
}

export interface ResultsResponse {
  rounds: RoundResult[]
  final_decision_maker: string | null
  completed: boolean
}

export interface Identity {
  sessionId: string
  participantId: string
  displayName: string
}

/* ---------- WebSocket events (server → client) ---------- */

export type ServerEvent =
  | { type: 'session_state'; payload: SessionInfo }
  | { type: 'participant_joined'; payload: Participant }
  | { type: 'participant_left'; payload: { participant_id: string; display_name: string } }
  | {
      type: 'waiting_room_update'
      payload: {
        status: SessionStatus
        current_round?: number
        human_slots_required?: number
        human_slots_filled?: number
      }
    }
  | { type: 'experiment_started'; payload: { round: number } }
  | { type: 'round_started'; payload: { round: number; duration: number; ends_at?: string } }
  | { type: 'timer_update'; payload: { round: number; remaining: number } }
  | {
      type: 'new_message'
      payload: { sender: string; message: string; timestamp?: string; id?: string }
    }
  | { type: 'round_ended'; payload: { round: number } }
  | { type: 'vote_status'; payload: { round: number; votes_cast: number; total: number } }
  | { type: 'results_released'; payload: { round: number } }
  | { type: 'experiment_completed'; payload: Record<string, never> }
  | { type: 'session_expired'; payload: Record<string, never> }
  | { type: 'error'; payload: { message: string } }

/* ---------- WebSocket events (client → server) ---------- */

export type ClientEvent = { type: 'send_message'; payload: { message: string } }

export type ConnectionStatus = 'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed'
