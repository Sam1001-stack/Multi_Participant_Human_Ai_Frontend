/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_WS_BASE_URL?: string
  readonly VITE_USE_MOCK?: string
  readonly VITE_MOCK_ROUND_SECONDS?: string
  readonly VITE_SHOW_SESSION_INPUT?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
