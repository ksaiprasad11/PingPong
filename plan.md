# PingPong — Production Server Incident Copilot Plan

## 1. Overview
**PingPong** is a voice-first production server incident copilot for lean startup teams, connecting a server diagnostic agent (powered by Gemini API + Graphify repository dependency context) with Wispr Flow voice workflows.

## 2. Architecture & Directory Separation
The repository is strictly separated into `client/` (Frontend) and `server/` (Backend), orchestrated with Docker:

```text
PingPong/
├── plan.md
├── docker-compose.yml
├── .env.example
├── client/                     # React + TypeScript + Vite + Tailwind + shadcn/ui
│   ├── Dockerfile
│   ├── nginx.conf              # Serves SPA & proxies /api/* to backend
│   ├── package.json
│   └── src/
│       ├── components/         # Sidebar, TwinEyeAvatar, VoicePromptBar, ConnectModal, shadcn/ui
│       ├── pages/              # Home, ConnectionsStatus, RepoStructure, HumanHistory, WisprHistory, ProfileTeam
│       ├── types/              # Shared TypeScript interfaces
│       └── lib/                # API client, Speech/TTS helpers, fallback Graphify data
└── server/                     # Node.js + Express + TypeScript
    ├── Dockerfile
    ├── package.json
    └── src/
        ├── index.ts            # Express app & route mounting
        ├── data/mockStore.ts   # Seeded realistic production incident, Graphify, history & team data
        ├── services/gemini.ts  # Gemini API diagnostic integration + context-aware fallback
        └── routes/api.ts       # REST API endpoints
```

## 3. Visual Theme & Design System
- **Background**: Deep Black (`#000000` / `#090A0C`)
- **Foreground Glass Cards & Panels**: Translucent Slate Blue (`#4A7FA7` at low opacity with `backdrop-blur-md` and subtle `#4A7FA7` borders)
- **Text & Icons**: Bone White (`#F7F6F2`)
- **UI Framework**: `shadcn/ui` components styled via CSS variables in `dark` mode with `Inter` typography.

## 4. Layout & Pages
1. **Persistent Left Sidebar**:
   - Top navigation: `Home`, `Connection's Status` (Page 1), `Structure` (Page 2), `History` (expands to `1. History with Agent and Human` -> Page 3, `2. Agent with Wispr Flow` -> Page 4).
   - Bottom-left: Profile button -> Page 5 (`Team Members & Status`).
2. **Home (`/`)**:
   - Top-left: Notification Bell badge with active problem count (navigates to Page 1).
   - Top-right: `Connect` button (modal to link repo/server or import Graphify `graph.json`).
   - Centerpiece: Circular twin-eye agent avatar with `"I'm here"` label, reactive to `idle`, `listening`, `thinking`, and `speaking` states.
   - Bottom: `"Ask..."` voice/text prompt bar using Web Speech API (`SpeechRecognition`) and `SpeechSynthesis` for spoken responses.
3. **Page 1 — Connections / Repo Status (`/connections`)**:
   - Left file/repo tree + Right split view: `Condition` (live server metrics) & `Problems` (active critical issues) + `"Trigger Simulated Alert"` button.
4. **Page 2 — Repo Structure (Powered by Graphify) (`/structure`)**:
   - Left glass panel: Collapsible repository directory/file tree.
   - Right glass panel: Interactive Graphify dependency graph (`nodes` + directed `links`/`edges`) with incident impact highlighting and node-click inspection showing connected files and affected services.
   - Loads from `GET /api/repo/graphify` with built-in sample fallback.
5. **Page 3 — Agent History with Human (`/history/human`)**:
   - Past troubleshooting conversations and engineering decisions between developers and the agent.
6. **Page 4 — Agent and Wispr Flow History (`/history/wispr`)**:
   - Log of spoken server alerts and two-way voice Q&A loops with Wispr Flow.
7. **Page 5 — Team Members & Status (`/profile`)**:
   - Current user profile and startup team members with live status badges (`On-Call`, `Online`, `Investigating`, `Offline`).

## 5. Backend API Endpoints (`server/`)
- `GET /api/health` — Container healthcheck.
- `GET /api/repo/graphify` — Returns Graphify `nodes`, `links`/`edges`, `fileTree`, and incident impact highlights.
- `POST /api/repo/connect` — Links a repo/server or imports custom `graph.json`.
- `GET /api/status` — Returns server `condition` metrics and active `problems`.
- `POST /api/alerts/trigger` — Triggers a simulated critical server alert and logs a Wispr Flow voice alert.
- `POST /api/alerts/resolve` — Resolves an active problem.
- `POST /api/agent/ask` — Calls Gemini API with active problems + Graphify dependency context, returns concise speech-ready answer, and logs to history.
- `GET /api/history` — Returns human-agent history and Wispr Flow voice loop history.
- `GET /api/team` — Returns user profile and team members with live statuses.

## 6. Docker Setup
- `server/Dockerfile`: Multi-stage Node 22 Alpine build compiling TypeScript and running `node dist/index.js` on port `4000`.
- `client/Dockerfile`: Multi-stage Node 22 build running `vite build` and serving via `nginx:alpine` on port `80` with `/api` reverse proxy to `backend:4000`.
- `docker-compose.yml`: Defines `backend` and `frontend` services with healthcheck, environment variables (`GEMINI_API_KEY`), and shared bridge network.
