<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# CubeDSA

Interactive 3D Data Structures & Algorithms visualizer featuring 3D Pathfinding Lattice (A\*, BFS, DFS), 3D Binary Search Trees, 3D Minimax with Alpha-Beta Pruning, Heaps, Linked Lists, Stacks, Queues, and Array Search.

View your app in AI Studio: https://ai.studio/apps/55290925-8a14-4e8a-8ada-5163d00773e5

## Project Structure

```
CubeDSA-main/
├── frontend/          # React 19 + Vite + Three.js / R3F 3D visualizer
│   ├── public/        # Static assets
│   └── src/
│       ├── app/       # Root application shell (App.tsx)
│       ├── components/# 3D scene & HUD components
│       ├── engine/    # Pure TypeScript DSA engines & metadata
│       ├── services/  # Typed backend API client
│       └── types/     # Frontend type re-exports
├── backend/           # Express + TypeScript + Gemini API server
│   └── src/
│       ├── config/    # Environment configuration
│       ├── controllers/# HTTP request handlers
│       ├── middleware/# Request logging & centralized error handling
│       ├── routes/    # Versioned/grouped /api routes
│       └── services/  # Gemini AI & domain services
└── shared/            # Shared TypeScript domain & API contracts
    └── src/
```

## Run Locally

**Prerequisites:** Node.js >= 20

1. Install all workspace dependencies from the repository root:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY` if using AI step explanations.
3. Start the frontend and backend in separate terminals:
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```
4. Type-check or build all workspaces:
   ```bash
   npm run lint
   npm run build
   ```
