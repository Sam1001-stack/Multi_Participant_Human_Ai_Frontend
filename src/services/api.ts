import { config, endpoints } from '@/config'
import { mockApi } from '@/mocks/mockServer'
import {
  normalizeParticipant,
  normalizeResults,
  normalizeSession,
  type PublicConfig,
} from '@/services/adapters'
import type {
  JoinRequest,
  JoinResponse,
  Participant,
  ResultsResponse,
  SessionInfo,
  VoteRequest,
  VoteResponse,
} from '@/types/experiment'

export type ApiErrorKind = 'not_found' | 'expired' | 'conflict' | 'invalid' | 'network' | 'server'

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status: number

  constructor(kind: ApiErrorKind, message: string, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.status = status
  }
}

function kindFromStatus(status: number): ApiErrorKind {
  if (status === 404) return 'not_found'
  if (status === 410) return 'expired'
  if (status === 409) return 'conflict'
  if (status === 400 || status === 422) return 'invalid'
  return 'server'
}

async function readErrorMessage(response: Response) {
  try {
    const body = await response.json()
    if (typeof body?.detail === 'string') return body.detail
    if (typeof body?.message === 'string') return body.message
  } catch {
    // Body was not JSON; fall through to the generic message.
  }
  return `Request failed with status ${response.status}`
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${config.apiBaseUrl}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...init?.headers },
    })
  } catch {
    throw new ApiError('network', 'Unable to reach the experiment server. Please check your connection.')
  }

  if (!response.ok) {
    throw new ApiError(kindFromStatus(response.status), await readErrorMessage(response), response.status)
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

let cachedConfig: PublicConfig | null = null

async function getPublicConfig(): Promise<PublicConfig> {
  if (cachedConfig) return cachedConfig
  try {
    cachedConfig = await request<PublicConfig>(endpoints.config())
  } catch {
    cachedConfig = {
      name: 'Group Decision Experiment',
      participants_per_session: 3,
      discussion_rounds: 2,
      round_duration_seconds: 60,
      voting_enabled: true,
      reveal_results_after_each_round: true,
      results_transition_seconds: 5,
      prevent_self_voting: true,
      human_slots_required: 3,
    }
  }
  return cachedConfig
}

export interface ExperimentApi {
  join(body: JoinRequest): Promise<JoinResponse>
  getSession(sessionId: string, participantId?: string): Promise<SessionInfo>
  getParticipants(sessionId: string): Promise<Participant[]>
  submitVote(sessionId: string, body: VoteRequest): Promise<VoteResponse>
  getResults(sessionId: string): Promise<ResultsResponse>
  postMessage(sessionId: string, participantId: string, message: string): Promise<void>
  getPublicConfig(): Promise<PublicConfig>
}

const httpApi: ExperimentApi = {
  async join(body) {
    const raw = await request<Record<string, unknown>>(endpoints.join(), {
      method: 'POST',
      body: JSON.stringify(body.session_id ? { session_id: body.session_id } : {}),
    })
    return {
      session_id: String(raw.session_id),
      participant_id: String(raw.participant_id),
      display_name: String(raw.display_name),
    }
  },

  async getSession(sessionId, participantId) {
    const query = participantId ? `?participant_id=${encodeURIComponent(participantId)}` : ''
    const [raw, publicConfig] = await Promise.all([
      request<unknown>(`${endpoints.session(sessionId)}${query}`),
      getPublicConfig(),
    ])
    return normalizeSession(raw, publicConfig)
  },

  async getParticipants(sessionId) {
    const raw = await request<unknown[]>(endpoints.participants(sessionId))
    return (Array.isArray(raw) ? raw : []).map(normalizeParticipant)
  },

  async submitVote(sessionId, body) {
    const participants = await this.getParticipants(sessionId)
    const candidate = participants.find((p) => p.display_name === body.voted_for)
    if (!candidate) {
      throw new ApiError('invalid', 'Selected participant is not available for voting.', 422)
    }

    await request(endpoints.vote(sessionId), {
      method: 'POST',
      body: JSON.stringify({
        participant_id: body.participant_id,
        round_number: body.round,
        candidate_id: candidate.participant_id,
      }),
    })
    return { accepted: true }
  },

  async getResults(sessionId) {
    const raw = await request<unknown>(endpoints.results(sessionId))
    return normalizeResults(raw)
  },

  async postMessage(sessionId, participantId, message) {
    await request(endpoints.messages(sessionId), {
      method: 'POST',
      body: JSON.stringify({ participant_id: participantId, content: message }),
    })
  },

  getPublicConfig,
}

const bridgedMockApi: ExperimentApi = {
  ...mockApi,
  async postMessage(sessionId, _participantId, message) {
    // Mock path delivers chat over the WebSocket transport; REST is a no-op here.
    void sessionId
    void message
  },
  async getPublicConfig() {
    return {
      name: 'Group Decision Experiment',
      participants_per_session: 3,
      discussion_rounds: 2,
      round_duration_seconds: config.mockRoundSeconds,
      voting_enabled: true,
      reveal_results_after_each_round: true,
      results_transition_seconds: 9,
      prevent_self_voting: true,
      human_slots_required: 3,
    }
  },
}

export const api: ExperimentApi = config.useMock ? bridgedMockApi : httpApi
