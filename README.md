# Group Decision Experiment — Frontend

React frontend for a 3-participant group decision-making experiment (MPIB / Center for Humans and Machines technical assessment).

Participants only ever see neutral labels (**Player A / B / C**). Human vs AI types are never shown.

## Live demo

| Service | URL |
| --- | --- |
| Frontend | https://multi-participant-human-ai-frontend.vercel.app |
| Backend API | https://multi-participant-human-ai-backend.vercel.app |
| Backend status | https://multi-participant-human-ai-backend.vercel.app/status |

The production build points `VITE_API_BASE_URL` / `VITE_WS_BASE_URL` at the live backend.

## Stack

- React + TypeScript + Vite
- Tailwind CSS + shadcn/ui + Lucide
- React Router
- Fetch (REST) + native WebSocket

## Prerequisites

- Node.js **22.12+** (Vite 8 / React Router 8 require it; `nvm use 22.22.0` works on this machine)
- pnpm 9+ (or npm if pnpm is unavailable)
- Running FastAPI backend on `http://localhost:8000` (see `../backend/README.md`) for real experiments

## Setup

```bash
cd project
cp .env.example .env
pnpm install
```

`.env` defaults:

```env
VITE_API_BASE_URL=http://localhost:8000
```

## Run against the real backend

### Backend (local Postgres)

```bash
cd backend
# .env should point at localhost Postgres, e.g.
# DATABASE_URL=postgresql+psycopg2://experiment:experiment@127.0.0.1:5432/experiment
.\.venv\Scripts\python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Or with Docker: `docker compose up --build`.

### Frontend (Node 22+)

```bash
cd project
nvm use 22.22.0
npx vite --host 127.0.0.1 --port 5173
```

Open http://127.0.0.1:5173 — this talks to the real FastAPI REST + WebSocket APIs (not the mock).

### Multi-human sessions

1. First participant joins without a Session ID (or leave the field empty).
2. Copy the Session ID from the waiting room.
3. Other humans join with that Session ID.

AI slots (if configured in backend `config.yml`) appear as ordinary Player labels and never reveal type.

## UI-only mock mode (optional)

For frontend UI smoke tests **without** FastAPI:

```bash
pnpm dev:mock
```

Or set `VITE_USE_MOCK=true` in `.env`.

The mock lives in `src/mocks/mockServer.ts` and is development-only. Real experiment runs must use the FastAPI backend (`pnpm dev` with `VITE_USE_MOCK` unset/false).

## Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Dev server → real backend |
| `pnpm dev:mock` | Dev server → in-browser mock |
| `pnpm typecheck` | TypeScript check |
| `pnpm build` | Production build |
| `pnpm preview` | Preview production build |

## App flow

1. Welcome / Join (consent + optional Session ID)  
2. Waiting room (human slots only; AI seats stay hidden)  
3. Discussion (2 rounds, ~60s each — duration comes from backend `/api/config`)  
4. Voting (self-vote blocked by default)  
5. Round results → next round or final Decision Maker  

Backend status is authoritative. The frontend never decides when rounds start or end.

## Key design decisions / trade-offs

- **Adapters over UI rewrite** — `src/services/adapters.ts` normalizes FastAPI payloads into existing UI types to stay within assessment scope.
- **Display-only countdown** — when the timer hits zero the UI shows “Ending…”, but only backend `round_ended` / `voting_started` advances the phase.
- **Blind condition** — UI never renders participant types; waiting progress uses `human_slots_filled / human_slots_required`.
- **Chat** — real mode posts via REST and listens on WebSocket; mock mode can still use WS `send_message` for UI-only demos.
- **Identity** — tab-scoped `sessionStorage` so multiple humans can join from one browser.

See also `ai_prompts.md` for the AI-assisted development log required by the assessment.

## Project layout

```
src/
  components/   # common, experiment, discussion, voting, results, ui
  pages/        # Welcome, WaitingRoom, Discussion, Voting, Results
  services/     # api.ts, websocket.ts, adapters.ts
  hooks/
  context/
  types/
  mocks/        # optional UI-only simulation
```

## Environment variables

See `.env.example` for `VITE_API_BASE_URL`, `VITE_WS_BASE_URL`, `VITE_SHOW_SESSION_INPUT`, and mock flags.
