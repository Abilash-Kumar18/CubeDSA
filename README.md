# CubeDSA — 3D Interactive Data Structures & Algorithms Visualizer

**CubeDSA** is an interactive, browser-based 3D Data Structures and Algorithms visualizer built with **React Three Fiber**, **TypeScript**, and **Three.js**. Instead of flat 2D grids, CubeDSA renders graphs, trees, and pathfinding lattices in an explorable 3D space with step-by-step execution playback, synced code highlighting, and live complexity telemetry.

---

## ✨ Key Features

- **Interactive 3D Canvas:** Orbit, zoom, and inspect 3D nodes, weighted edges, and spatial trees rendered at 60 FPS using WebGL.
- **Step-by-Step Execution Engine:** Powered by TypeScript generator functions (`function*`), allowing users to play, pause, adjust speed, and scrub forward or backward through every algorithm state.
- **Supported Algorithms & Structures:**
  - **Graph Pathfinding:** A* Search (with $g(n)$, $h(n)$, and $f(n)$ node heuristics), Breadth-First Search (BFS), and Depth-First Search (DFS).
  - **Game & Decision Trees:** Minimax with Alpha-Beta Pruning (visually dimming pruned subtrees in 3D space).
  - **Interactive Editing:** Click nodes in 3D space to set Start/Goal points or toggle obstacle cubes.
- **Synced Code & Telemetry HUD:** Floating glassmorphism overlay featuring live pseudocode line highlighting, frontier/queue inspection, visited node counts, and Big-O time/space complexity.

---

## 🛠️ Tech Stack

- **Frontend:** React, TypeScript, Vite
- **3D Rendering:** Three.js, React Three Fiber (`@react-three/fiber`), Drei (`@react-three/drei`)
- **State Management:** Zustand
- **Styling & Icons:** Tailwind CSS, Lucide React

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/roopadeva48-tech/CubeDSA.git
cd CubeDSA

# Install dependencies
npm install

# Start the development server
npm run dev
```
