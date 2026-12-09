const apiBase = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000').replace(/\/$/, '')

function deriveWsBase(httpBase: string) {
  return httpBase.replace(/^http/, 'ws')
}

export const config = {
  apiBaseUrl: apiBase,
  wsBaseUrl: (import.meta.env.VITE_WS_BASE_URL ?? deriveWsBase(apiBase)).replace(/\/$/, ''),
  /** Development only: replaces REST + WebSocket with an in-browser simulation. */
  useMock: import.meta.env.VITE_USE_MOCK === 'true' || import.meta.env.MODE === 'mock',
  mockRoundSeconds: Number(import.meta.env.VITE_MOCK_ROUND_SECONDS ?? 60),
  /** Show the Session ID field on the welcome screen. Defaults on so multi-human sessions can share an ID. */
  showSessionInput: import.meta.env.VITE_SHOW_SESSION_INPUT !== 'false',
}

/** Endpoint paths are centralised so they can be changed in one place. */
export const endpoints = {
  join: () => `/api/sessions/join`,
  session: (sessionId: string) => `/api/sessions/${encodeURIComponent(sessionId)}`,
  participants: (sessionId: string) =>
    `/api/sessions/${encodeURIComponent(sessionId)}/participants`,
  messages: (sessionId: string) => `/api/sessions/${encodeURIComponent(sessionId)}/messages`,
  vote: (sessionId: string) => `/api/sessions/${encodeURIComponent(sessionId)}/vote`,
  results: (sessionId: string) => `/api/sessions/${encodeURIComponent(sessionId)}/results`,
  config: () => `/api/config`,
  socket: (sessionId: string, participantId: string) =>
    `/ws/${encodeURIComponent(sessionId)}/${encodeURIComponent(participantId)}`,
}

export const PLAYER_SLOTS = ['Player A', 'Player B', 'Player C'] as const
