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
├── docker-compose.yml            # Local stack orchestration (Postgres, Redis, API, Runner)
├── .env.example                  # Environment variable template
├── Docs/                         # PRD & UI component flow specs
├── shared/                       # @cubedsa/shared — shared types & API contracts
│   └── src/
│       ├── dsa.ts                # Visualizer modes, 3D node/edge types, step telemetry
│       ├── api.ts                # Health & AI explanation request/response DTOs
│       └── index.ts
├── frontend/                     # @cubedsa/frontend — React + Vite + Three.js client
│   ├── public/                   # Static assets
│   └── src/
│       ├── app/                  # Root application shell (App.tsx)
│       ├── pages/                # Route-level pages
│       ├── components/
│       │   ├── hud/              # Controls, Inspector, Legend, Narrator, PlaybackDock
│       │   └── scene/            # 3D Canvas, Nodes/Edges, Starfield, WebGL utils
│       ├── engine/               # Pure TypeScript DSA algorithms & metadata
│       ├── services/             # Typed backend API client (/api/*)
│       ├── stores/               # Client state management
│       └── types/                # Frontend type re-exports from @cubedsa/shared
├── backend/                      # @cubedsa/backend — API server, DB & workers
│   ├── src/                      # Current Express + Gemini API server
│   ├── app/                      # Target FastAPI application (main.py, config.py, dependencies.py)
│   ├── db/                       # Database models, session & seed scripts
│   └── workers/                  # Celery execution & trace background tasks
└── runner/                       # Isolated code execution sandbox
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

## Architecture & Flow Diagrams

The diagrams below outline the target full-stack CubeDSA architecture and user/component flows (detailed in [Pages & Component Flow](Docs/CubeDSA_Pages_Component_Flow.md)).

### High-Level User Flow

```mermaid
flowchart TD
    A[Landing Page /] --> B{User action}
    B -->|Try demo| C[Public Visualizer Lab /visualizer]
    B -->|Create account| D[Register /register]
    B -->|Sign in| E[Login /login]
    C --> F{Save progress?}
    F -->|No| C
    F -->|Yes| E
    D --> G[Dashboard /dashboard]
    E --> G

    G --> H[Learning Path /paths/:slug]
    G --> I[Problem List /problems]
    G --> J[Review Queue]
    G --> K[Recent Submissions /submissions]
    G --> L[Profile /profile]
    G --> M[Settings /settings]

    H --> N[Pattern Detail /patterns/:slug]
    H --> O[Problem Workspace /problems/:slug]
    I --> O
    J --> O
    N --> O

    O --> P[Read concept and objectives]
    P --> Q[Predict state / checkpoint]
    Q --> R[Write code in Monaco]
    R --> S{Choose action}
    S -->|Run samples/custom input| T[Run result / Console]
    S -->|Submit| U[Submission job / Verdict]
    S -->|Visualize| V[Trace and Visualization Panel]
    S -->|Ask for help| W[Hint Ladder / AI Mentor]

    T --> R
    U --> X{Result}
    X -->|Accepted| Y[Reflection and Mastery Check]
    X -->|Wrong/Error| Z[Failure Explanation]
    Z --> W
    W --> R
    V --> AA[Step / Play / Pause / Speed / 2D-3D]
    AA --> R
    Y --> AB[Progress + Review Queue]
    AB --> G

    K --> AC[Submission Detail]
    AC --> V
    AC --> R

    subgraph Admin[Admin area]
      AD[Admin Problems /admin/problems]
      AE[Admin Paths /admin/paths]
      AF[Admin Operations /admin/operations]
      AD --> AG[Publish Problem]
      AE --> AH[Publish Learning Path]
      AF --> AI[Monitor Queues and Errors]
    end
```

### Core Problem Workspace Flow

```mermaid
flowchart LR
    A[Problem Header] --> B[Objectives and Statement]
    B --> C[Code Editor]
    C --> D{Action Bar}

    D -->|Run| E[Sample or Custom Input]
    E --> F[Console Panel]
    F --> C

    D -->|Submit| G[Submission Queue]
    G --> H[Verdict and Test Results]
    H --> I{Accepted?}
    I -->|No| J[Failure Category]
    I -->|Yes| K[Reflection and Mastery Check]
    J --> L[Hint Ladder / AI Explain Error]
    L --> C
    K --> M[Progress Update and Review Date]

    D -->|Visualize| N[Trace Request]
    N --> O[Trace Frames]
    O --> P[VizPanel]
    P --> Q[Timeline and Playback]
    P --> R[Variables and Call Stack]
    P --> S[2D / 3D Renderer]
    P --> C

    D -->|View history| T[Submission History]
    T --> U[Compare Code / Re-visualize]
    U --> C
```

### Visualization Component Flow

```mermaid
flowchart TD
    A[Canonical Demo or User Code] --> B{Visualization source}
    B -->|Canonical engine| C[TypeScript Generator]
    B -->|Supported Python code| D[Trace Worker]
    B -->|Unsupported code| E[Generic Runtime Trace or Clear Fallback]

    C --> F[VizStep Frames]
    D --> G[Line / Locals / Call Stack Events]
    G --> H[Type Detector and DS Adapter]
    H --> F
    E --> I[Fallback Message]
    I --> F

    F --> J[Frame Validation and Limits]
    J --> K[VizStore]
    K --> L[VizCanvas]
    L --> M[2D Renderer]
    L --> N[3D R3F Renderer]
    K --> O[PlaybackControls]
    K --> P[Timeline]
    K --> Q[StepExplanation]
    K --> R[VariablesPanel]
    K --> S[CallStackPanel]
    K --> T[ComplexityPanel]
```

### AI & Hint Flow

```mermaid
flowchart TD
    A[Learner clicks AI or Hint] --> B{AI mode enabled?}
    B -->|No| C[Show enable-AI explanation or curated hint]
    B -->|Yes| D[Select help level]
    D --> E[L1 Nudge]
    D --> F[L2 Explain Error]
    D --> G[L3 Approach]
    D --> H[L4 Small Fix]
    H --> I{Explicit confirmation?}
    I -->|No| J[Do not reveal snippet]
    I -->|Yes| K[Generate narrowly scoped snippet]

    E --> L[AI Gateway]
    F --> L
    G --> L
    K --> L
    L --> M[Prompt and Input Guardrails]
    M --> N[Gemini Provider]
    N --> O[Output Filter]
    O --> P[AI Mentor Panel]
    P --> Q[Ask follow-up]
    P --> R[Return to Editor]
```

### Backend Request & Execution Architecture

```mermaid
sequenceDiagram
    participant U as Learner Browser
    participant F as React Frontend
    participant A as FastAPI API
    participant DB as PostgreSQL
    participant Q as Redis/Celery
    participant W as Worker
    participant R as Isolated Runner
    participant AI as AI Provider

    U->>F: Click Run, Submit, Visualize, or Ask AI
    F->>A: Authenticated API request
    A->>A: Validate request and apply rate limit
    A->>DB: Create submission/session/job record
    A->>Q: Enqueue execution/trace task
    A-->>F: Job ID / session ID
    Q->>W: Deliver task
    W->>R: Send bounded code and one test input
    R-->>W: Output, verdict, runtime, trace events
    W->>DB: Persist result and progress signal
    F->>A: Poll status or open SSE stream
    A-->>F: Status, verdict, frames, or AI tokens
    F-->>U: Render console, visualization, hints, and progress

    U->>F: Request AI help
    F->>A: Problem + code + verdict + hint level
    A->>AI: Guarded minimal context
    AI-->>A: Streamed response
    A-->>F: SSE/fetch stream
    F-->>U: Render AI Mentor response
```

---

## Documentation

- [Product Requirements Document](Docs/CubeDSA%20%E2%80%94%20Product%20Requirements%20Document%20(2).md)
- [Pages & Component Flow](Docs/CubeDSA_Pages_Component_Flow.md)
