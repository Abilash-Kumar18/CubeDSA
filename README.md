<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# CubeDSA

Interactive 3D Data Structures & Algorithms visualizer built with React 19, TypeScript, Vite, Tailwind CSS v4, and Three.js (`@react-three/fiber` / `@react-three/drei`), paired with an Express + Gemini API backend in an npm workspaces monorepo.

View your app in AI Studio: https://ai.studio/apps/55290925-8a14-4e8a-8ada-5163d00773e5

---

## Features & Visualizers

CubeDSA currently supports **12 interactive 3D visualization modes** across three categories, with step-by-step playback, pseudocode highlighting, live telemetry, and custom/randomized inputs:

- **Graphs & Trees**
  - **3D Pathfinding Lattice**: A\*, Breadth-First Search (BFS), and Depth-First Search (DFS) with interactive obstacles, start/goal editing, and `4x4x4` / `5x5x3` grids
  - **Binary Search Tree (BST)**: Search and In-Order Traversal
  - **Minimax Game Tree**: Minimax with Alpha-Beta Pruning and standard Minimax
  - **Binary Heap**: Min-Heap and Max-Heap construction/operations
- **Linear Structures**
  - **Singly Linked List**: Search, Reverse, and Traverse
  - **Doubly Linked List**: Bidirectional Search and Walk
  - **Stack**: Push/Pop operations and Search
  - **Queue**: Enqueue/Dequeue operations and Search
- **Search & Extremes**
  - **Binary Search**, **Linear Search**, **Find Minimum**, and **Find Maximum**

---

## Tech Stack

- **Frontend (`@cubedsa/frontend`)**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Three.js, `@react-three/fiber`, `@react-three/drei`, `lucide-react`, `motion`
- **Backend (`@cubedsa/backend`)**: Node.js, Express 4, TypeScript (`tsx`), `@google/genai`, `dotenv`
- **Shared (`@cubedsa/shared`)**: Shared TypeScript domain types and API contracts

---

## Project Structure

```text
CubeDSA/
├── package.json                  # npm workspaces root ("shared", "frontend", "backend")
├── tsconfig.base.json            # Shared TypeScript compiler settings
├── .env.example                  # Environment variable template
├── Docs/                         # Product Requirements Document & UI flow specs
├── shared/                       # @cubedsa/shared — domain & API contracts
│   └── src/
│       ├── dsa.ts                # Visualizer modes, 3D node/edge types, step telemetry
│       ├── api.ts                # Health & AI explanation request/response DTOs
│       └── index.ts
├── frontend/                     # @cubedsa/frontend — React + Vite + Three.js client
│   ├── public/                   # Static assets
│   └── src/
│       ├── app/                  # Root application shell (App.tsx)
│       ├── components/
│       │   ├── hud/              # Controls, Inspector, Legend, Narrator, PlaybackDock
│       │   └── scene/            # 3D Canvas, Nodes/Edges, Starfield, WebGL utils
│       ├── engine/               # Pure TypeScript DSA algorithms & metadata
│       ├── services/             # Typed backend API client (/api/*)
│       └── types/                # Frontend type re-exports from @cubedsa/shared
└── backend/                      # @cubedsa/backend — Express + Gemini API server
    └── src/
        ├── config/               # Environment loader (PORT, GEMINI_API_KEY, APP_URL)
        ├── controllers/          # HTTP request handlers (health, ai)
        ├── middleware/           # Request logger & centralized error handler
        ├── routes/               # /api/health and /api/ai routes
        ├── services/             # Gemini AI step-explanation service
        ├── app.ts                # Express app & production static serving
        └── index.ts              # Server bootstrap & graceful shutdown
```

---

## Getting Started

**Prerequisites:** Node.js `>= 20` and npm

1. **Install workspace dependencies** from the repository root:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and set your Gemini API key if using AI step explanations:
   ```env
   PORT=4000
   NODE_ENV=development
   GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
   GEMINI_MODEL="gemini-2.5-flash"
   APP_URL="http://localhost:3000"
   ```

3. **Run in development** (start backend and frontend in separate terminals):
   ```bash
   npm run dev:backend   # Starts Express API on http://localhost:4000
   npm run dev:frontend  # Starts Vite dev server on http://localhost:3000 (proxies /api -> :4000)
   ```

---

## Available Scripts

Run from the repository root:

| Command | Description |
| --- | --- |
| `npm run dev` / `npm run dev:frontend` | Start the Vite frontend dev server on port `3000` |
| `npm run dev:backend` | Start the Express backend in watch mode (`tsx watch`) on port `4000` |
| `npm run lint` | Type-check all workspaces (`tsc --noEmit`) |
| `npm run build` | Build both `frontend` (`dist/`) and `backend` (`dist/`) |
| `npm run start` | Run the compiled backend in production mode |
| `npm run clean` | Remove build artifacts across all workspaces |

---

## Backend API Endpoints

- `GET /api/health` — Returns service status, timestamp, and whether `GEMINI_API_KEY` is configured.
- `POST /api/ai/explain` — Accepts `{ mode, algorithm, stepIndex, narration, question? }` and returns a Gemini-generated step explanation.

---

## Documentation

- [Product Requirements Document](Docs/CubeDSA%20%E2%80%94%20Product%20Requirements%20Document%20(2).md)
- [Pages & Component Flow](Docs/CubeDSA_Pages_Component_Flow.md)
