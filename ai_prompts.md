# AI-Assisted Development Log (Frontend)

Assessment encourages AI tooling. This log records models, tools, and the prompts/themes used to build the React frontend.

## Tools & models

| Tool | Model / mode | Used for |
| --- | --- | --- |
| Cursor Agent | Composer / Auto (Grok Build) | Integration with FastAPI, adapters, waiting-room UX, live QA, assessment fixes |
| Cursor IDE | Inline edits | Small UI/copy fixes |

Exact chat transcripts live in the Cursor session history for this workspace; this file is the submission-facing summary of prompts and outcomes.

## Goal of AI use

Wire a React experiment UI to the real backend under a 4-hour-friendly scope: keep working screens, enforce blind anonymity, trust backend status/timers, and avoid redesign churn.

## Prompt log (chronological themes)

### 1. Frontend ↔ backend contract
**Prompt intent:** Connect the Vite/React app to FastAPI REST + WebSocket without redesigning the whole UI. Normalize schema drift.

**Outcome:** `services/api.ts`, `services/websocket.ts`, `services/adapters.ts`; backend status drives `PhaseGate` routes.

### 2. Blind condition in the UI
**Prompt intent:** Never show human vs AI. Waiting progress must use human slots only so mixed conditions are not inferable.

**Outcome:** Player A/B/C labels only; identical `PlayerMark` styling; waiting room uses `human_slots_*`.

### 3. Phase flow
**Prompt intent:** Welcome → waiting → discussion → voting → results, with identity restore on refresh.

**Outcome:** Routes + `PhaseGate`; `sessionStorage` identity; reconnect backoff + `resync()`.

### 4. Discussion / voting UX
**Prompt intent:** Display-only countdown; composer paused when offline; private votes with self-vote blocked; confirm before submit.

**Outcome:** `CountdownTimer`, `MessageInput`, `CandidateOptions`, `VoteConfirmDialog`, results components.

### 5. Mock mode for UI smoke tests
**Prompt intent:** Optional in-browser mock so UI can be exercised without Postgres.

**Outcome:** `mocks/mockServer.ts` + `pnpm dev:mock` (not used for real experiments).

### 6. Assessment alignment fixes
**Prompt intent:** Resolve partial requirements — Welcome instructions must match ~1 minute rounds from `/api/config`, and add an AI usage log for the frontend repo.

**Outcome:** `InstructionList` driven by public config (`discussion_rounds`, `round_duration_seconds`); this log added.

## What remained human-owned

- Keeping the Lovable/assessment visual structure instead of a full redesign
- Privacy wording and consent checkbox
- Choosing REST write + WS fan-out for chat on the real backend
- Verifying live join/vote flows against the API

## Interview talking points

- Why the frontend never ends a round when the countdown hits zero
- How adapters isolate UI types from backend wire formats
- How waiting-room copy stays honest across Scenarios A/B/C without leaking AI seats
