# Remediation Prompt — Frontend Gap Closure

Act as a Senior Frontend Engineer. Close every gap between the current React frontend (`project/`) and the master experiment-platform prompt. Ship a polished, locally runnable research UI integrated with the FastAPI backend.

## Goals

1. Meet all master-prompt screens, architecture, integration, and deliverables.
2. Keep the UI minimal, academic, and anonymous (Player A/B/C only).
3. Prefer backend-authoritative state; no permanent fake experiment truth.
4. Document setup clearly and run the app locally.

## Gaps to resolve (checklist)

### Deliverables
- [x] Add `project/README.md` with install, env, mock vs real backend, and run instructions.
- [x] Add `project/.env.example` documenting `VITE_API_BASE_URL`, `VITE_WS_BASE_URL`, `VITE_USE_MOCK`, `VITE_MOCK_ROUND_SECONDS`, `VITE_SHOW_SESSION_INPUT`.

### Naming / copy
- [x] Rename `WaitingPage` → `WaitingRoomPage` (file, exports, routes/imports).
- [x] Change voting heading to exactly **Cast Your Vote**.

### Functional fixes
- [x] Fix join → waiting flash: setting identity must enter bootstrapping/loading so PhaseGate never shows “Unable to load your session” right after a successful join.
- [x] Persist and use backend `round_started.duration` for the discussion countdown progress bar (do not hardcode 60 when the server sends another value).
- [x] Call `GET /api/sessions/{session_id}/participants` during waiting-room refresh / resync so the participants REST contract is actually used.
- [x] Show Session ID after join (waiting room and/or header) so multi-human sessions can be confirmed.
- [x] Default Session ID input visible unless explicitly disabled (`VITE_SHOW_SESSION_INPUT=false`), because shared sessions need it.
- [x] Emphasize reconnection status on the Discussion screen (inline banner), not only in the global header.

### Isolation / quality
- [x] Document that `src/mocks/mockServer.ts` is optional UI-only (`pnpm dev:mock` / `VITE_USE_MOCK=true`) and that normal `pnpm dev` talks to FastAPI.
- [x] Keep anonymous labels only — never surface human/AI types.
- [x] Align REST/WebSocket adapters with the real FastAPI schemas (status casing, field names, message REST, vote candidate IDs).
- [x] Typecheck cleanly; run frontend locally against the backend (or mock for UI smoke).

## Non-goals

- Do not invent backend endpoints.
- Do not add marketing UI, dashboards, or decorative complexity.
- Do not reveal participant types.

## Done when

All checklist items are complete, TypeScript passes, README + `.env.example` exist, and `pnpm dev` serves the experiment UI locally.
