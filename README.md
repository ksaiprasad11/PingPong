# PingPong — Voice-First Production Incident Copilot

PingPong is a full-stack web application (React + TypeScript frontend and Node.js + Express backend) for a voice-first production server incident copilot connecting a server diagnostic agent with Wispr Flow for lean startup teams.

## Features

- **Home (Agent Hub)**: Interactive 3D Twin-Eye avatar with cursor tracking, click-to-listen voice input (Web Speech API with 2-second silence auto-send), spoken agent responses (`SpeechSynthesis`), file attachments, and text prompts.
- **Status (`Status and Health`)**: Repository file tree, live server health metrics (`CPU`, `Memory`, `P95 Latency`, `Error Rate`), active incident tracking, simulated alert triggering, and issue resolution.
- **Structure (`Files Structure`)**: Interactive Graphify dot-network canvas with a central repository hub dot, community-colored nodes, cursor-centered wheel/trackpad zoom, drag-to-pan, and instant graph generation from uploaded repository folders, source files, or `graph.json`.
- **History**:
  1. **History with Agent and Human** — searchable troubleshooting conversations and engineering decisions.
  2. **Agent with Wispr Flow** — spoken server alerts and two-way voice Q&A logs with speech replay.
- **Team & Profile**: On-call status management (`On-Call`, `Online`, `Investigating`, `Offline`).

---

## Project Structure

```text
PingPong/
├── client/                  # React + Vite + TypeScript + Tailwind + shadcn/ui
│   ├── Dockerfile           # Multi-stage Vite build -> Nginx Alpine
│   ├── nginx.conf           # Nginx SPA + /api reverse proxy config
│   ├── .dockerignore
│   └── src/
├── server/                  # Node.js + Express + TypeScript backend
│   ├── Dockerfile           # Multi-stage TypeScript build -> Node 22 Alpine
│   ├── .dockerignore
│   └── src/
├── graphify-out/            # Graphify knowledge graph artifacts (graph.json, graph.html)
├── docker-compose.yml       # Orchestrates pingpong-backend & pingpong-frontend
├── .env.example             # Environment variable template
└── plan.md                  # Architecture & implementation plan
```

---

## Docker Setup & Files

The project includes Docker configuration for both services and full-stack orchestration:

| File | Purpose |
| :--- | :--- |
| `docker-compose.yml` | Runs `pingpong-backend` (`4000:4000`, healthchecked on `/api/health`) and `pingpong-frontend` (`3000:80`, waits for healthy backend). |
| `server/Dockerfile` | Multi-stage `node:22-alpine` build that compiles TypeScript and runs `node dist/index.js` in production mode on port `4000`. |
| `client/Dockerfile` | Multi-stage `node:22-alpine` build that bundles the Vite app and serves static assets via `nginx:alpine` on port `80`. |
| `client/nginx.conf` | Serves the React SPA and proxies `/api` requests to the backend container. |

### Run with Docker

1. Copy the environment template:

   ```bash
   cp .env.example .env
   ```

   *(Optional)* Add your `GEMINI_API_KEY` in `.env` for live Gemini diagnostics. Without it, the backend uses its built-in context-aware diagnostic fallback.

2. Build and start both containers:

   ```bash
   docker compose up --build
   ```

3. Open the app:
   - **Frontend**: `http://localhost:3000`
   - **Backend API**: `http://localhost:4000/api/health`

To stop the containers:

```bash
docker compose down
```

---

## Local Development (Without Docker)

### 1. Backend (`server/`)

```bash
cd server
npm install
npm run dev
```

Runs on `http://localhost:4000`.

### 2. Frontend (`client/`)

```bash
cd client
npm install
npm run dev
```

Runs on `http://localhost:3000` (with `/api` proxied to `http://localhost:4000` via `client/vite.config.ts`).

---

## Backend API Endpoints

- `GET /api/health` — Backend healthcheck
- `GET /api/repo/graphify` — Graphify repository nodes, edges, file tree, and incident impacts
- `GET /api/repo/graphify-html` — Serves generated `graphify-out/graph.html`
- `POST /api/repo/connect` — Links repository/server metadata or imports Graphify JSON
- `GET /api/status` — Server health, telemetry, and active problems
- `POST /api/alerts/trigger` & `POST /api/alerts/resolve` — Simulates or resolves server incidents
- `POST /api/agent/ask` — Answers incident questions using Gemini (or fallback) with Graphify context
- `GET /api/history` — Returns human–agent and Wispr Flow voice histories
- `GET /api/team` & `PATCH /api/team/:id/status` — Team roster and live status updates
