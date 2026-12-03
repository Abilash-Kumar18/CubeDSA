import {
  AlgorithmStep,
  Edge3D,
  LatticeAlgorithm,
  LatticeSize,
  Node3D,
  NodeMetrics,
  NodeVisualState,
} from '../types/dsa';

export interface LatticeGraph {
  nodes: Node3D[];
  edges: Edge3D[];
  adjacency: Record<string, string[]>;
  dims: [number, number, number];
}

export function getLatticeDims(size: LatticeSize): [number, number, number] {
  return size === '4x4x4' ? [4, 4, 4] : [5, 5, 3];
}

export function coordToId(x: number, y: number, z: number): string {
  return `${x}-${y}-${z}`;
}

export function getDefaultObstacles(size: LatticeSize): Set<string> {
  if (size === '4x4x4') {
    // A sculptural 3D barrier slice in the middle of the 4x4x4 lattice
    return new Set([
      '1-1-1',
      '1-2-1',
      '1-1-2',
      '1-2-2',
      '2-1-1',
      '2-2-1',
      '2-1-2',
      '2-0-2',
      '1-3-1',
    ]);
  }
  return new Set([
    '2-0-1',
    '2-1-1',
    '2-2-1',
    '2-3-1',
    '2-1-0',
    '2-2-0',
    '2-2-2',
    '2-3-2',
    '1-2-1',
    '3-2-1',
  ]);
}

export function getDefaultEndpoints(size: LatticeSize): {
  startId: string;
  goalId: string;
} {
  const [nx, ny, nz] = getLatticeDims(size);
  return {
    startId: coordToId(0, 0, 0),
    goalId: coordToId(nx - 1, ny - 1, nz - 1),
  };
}

export function buildLatticeGraph(
  size: LatticeSize,
  obstacles: Set<string>,
  startId: string,
  goalId: string
): LatticeGraph {
  const dims = getLatticeDims(size);
  const [nx, ny, nz] = dims;
  const spacing = size === '4x4x4' ? 1.85 : 1.65;
  const offsetX = ((nx - 1) * spacing) / 2;
  const offsetY = ((ny - 1) * spacing) / 2;
  const offsetZ = ((nz - 1) * spacing) / 2;

  const nodes: Node3D[] = [];
  const nodeMap: Record<string, Node3D> = {};
  const adjacency: Record<string, string[]> = {};

  for (let x = 0; x < nx; x++) {
    for (let y = 0; y < ny; y++) {
      for (let z = 0; z < nz; z++) {
        const id = coordToId(x, y, z);
        const role =
          id === startId
            ? 'start'
            : id === goalId
            ? 'goal'
            : obstacles.has(id)
            ? 'obstacle'
            : 'normal';

        const node: Node3D = {
          id,
          label: `(${x}, ${y}, ${z})`,
          shortLabel: `${x}${y}${z}`,
          position: [
            x * spacing - offsetX,
            y * spacing - offsetY,
            z * spacing - offsetZ,
          ],
          role,
          gridCoord: [x, y, z],
        };
        nodes.push(node);
        nodeMap[id] = node;
        adjacency[id] = [];
      }
    }
  }

  const edges: Edge3D[] = [];
  const dirs: Array<[number, number, number]> = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];

  for (const node of nodes) {
    const [x, y, z] = node.gridCoord!;
    for (const [dx, dy, dz] of dirs) {
      const tx = x + dx;
      const ty = y + dy;
      const tz = z + dz;
      if (tx < nx && ty < ny && tz < nz) {
        const targetId = coordToId(tx, ty, tz);
        const targetNode = nodeMap[targetId];
        edges.push({
          id: `${node.id}__${targetId}`,
          from: node.id,
          to: targetId,
          fromPos: node.position,
          toPos: targetNode.position,
        });
        if (node.role !== 'obstacle' && targetNode.role !== 'obstacle') {
          adjacency[node.id].push(targetId);
          adjacency[targetId].push(node.id);
        }
      }
    }
  }

  return { nodes, edges, adjacency, dims };
}

function edgeKey(a: string, b: string): string {
  return a < b ? `${a}__${b}` : `${b}__${a}`;
}

function manhattan3D(a: Node3D, b: Node3D): number {
  const [ax, ay, az] = a.gridCoord!;
  const [bx, by, bz] = b.gridCoord!;
  return Math.abs(ax - bx) + Math.abs(ay - by) + Math.abs(az - bz);
}

function cloneMetrics(metrics: Record<string, NodeMetrics>): Record<string, NodeMetrics> {
  const copy: Record<string, NodeMetrics> = {};
  for (const k of Object.keys(metrics)) {
    copy[k] = { ...metrics[k] };
  }
  return copy;
}

function reconstructPath(
  cameFrom: Record<string, string | null>,
  goalId: string
): { pathNodes: string[]; pathEdges: string[] } {
  const pathNodes: string[] = [];
  let curr: string | null = goalId;
  while (curr) {
    pathNodes.push(curr);
    curr = cameFrom[curr] ?? null;
  }
  pathNodes.reverse();
  const pathEdges: string[] = [];
  for (let i = 0; i < pathNodes.length - 1; i++) {
    pathEdges.push(edgeKey(pathNodes[i], pathNodes[i + 1]));
  }
  return { pathNodes, pathEdges };
}

export function* runAStarGenerator(
  graph: LatticeGraph,
  startId: string,
  goalId: string
): Generator<AlgorithmStep, void, unknown> {
  const nodeMap: Record<string, Node3D> = {};
  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};

  for (const n of graph.nodes) {
    nodeMap[n.id] = n;
    states[n.id] = 'unvisited';
  }

  const startNode = nodeMap[startId];
  const goalNode = nodeMap[goalId];
  let stepIndex = 0;

  const gScore: Record<string, number> = { [startId]: 0 };
  const fScore: Record<string, number> = {
    [startId]: manhattan3D(startNode, goalNode),
  };
  const cameFrom: Record<string, string | null> = { [startId]: null };
  const openSet = new Set<string>([startId]);
  const closedSet = new Set<string>();

  states[startId] = 'frontier';
  metrics[startId] = {
    g: 0,
    h: manhattan3D(startNode, goalNode),
    f: fScore[startId],
  };

  yield {
    stepIndex: stepIndex++,
    narration: `Starting A* at ${startNode.label}. Estimated Manhattan distance to Goal ${goalNode.label} is h = ${metrics[startId].h}, so f = 0 + ${metrics[startId].h} = ${metrics[startId].f}.`,
    activeLine: 2,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: 0,
      frontierCount: openSet.size,
      pathCost: '—',
    },
  };

  while (openSet.size > 0) {
    let currId = '';
    let bestF = Infinity;
    let bestH = Infinity;
    for (const id of openSet) {
      const f = fScore[id] ?? Infinity;
      const h = metrics[id]?.h ?? Infinity;
      if (f < bestF || (f === bestF && h < bestH)) {
        bestF = f;
        bestH = h;
        currId = id;
      }
    }

    openSet.delete(currId);
    const currNode = nodeMap[currId];
    states[currId] = 'current';
    const currActiveEdge = cameFrom[currId] ? [edgeKey(cameFrom[currId]!, currId)] : [];

    yield {
      stepIndex: stepIndex++,
      narration: `Selecting lowest-cost Frontier node ${currNode.label} with f(n) = ${fScore[currId]} (g = ${gScore[currId]}, h = ${metrics[currId]?.h}).`,
      activeLine: 4,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: currActiveEdge,
      pathEdgeIds: [],
      prunedEdgeIds: [],
      telemetry: {
        visitedCount: closedSet.size,
        frontierCount: openSet.size,
        pathCost: '—',
      },
    };

    if (currId === goalId) {
      const { pathNodes, pathEdges } = reconstructPath(cameFrom, goalId);
      for (const pid of pathNodes) {
        states[pid] = 'path';
      }
      yield {
        stepIndex: stepIndex++,
        narration: `Goal ${goalNode.label} reached! Shortest 3D route reconstructed across ${pathNodes.length - 1} hops after exploring ${closedSet.size + 1} nodes.`,
        activeLine: 5,
        nodeStates: { ...states },
        nodeMetrics: cloneMetrics(metrics),
        activeEdgeIds: [],
        pathEdgeIds: pathEdges,
        prunedEdgeIds: [],
        telemetry: {
          visitedCount: closedSet.size + 1,
          frontierCount: openSet.size,
          pathCost: `${pathNodes.length - 1} steps`,
        },
      };
      return;
    }

    closedSet.add(currId);
    const neighbors = graph.adjacency[currId] || [];

    for (const nextId of neighbors) {
      if (closedSet.has(nextId)) continue;
      const tentativeG = gScore[currId] + 1;
      if (tentativeG < (gScore[nextId] ?? Infinity)) {
        cameFrom[nextId] = currId;
        gScore[nextId] = tentativeG;
        const h = manhattan3D(nodeMap[nextId], goalNode);
        const f = tentativeG + h;
        fScore[nextId] = f;
        metrics[nextId] = { g: tentativeG, h, f };
        openSet.add(nextId);
        states[nextId] = 'frontier';

        yield {
          stepIndex: stepIndex++,
          narration: `Checking neighbor ${nodeMap[nextId].label}: path cost g = ${tentativeG}, heuristic h = ${h}, total f = ${f} — adding to the Frontier queue.`,
          activeLine: 11,
          nodeStates: { ...states },
          nodeMetrics: cloneMetrics(metrics),
          activeEdgeIds: [edgeKey(currId, nextId)],
          pathEdgeIds: [],
          prunedEdgeIds: [],
          telemetry: {
            visitedCount: closedSet.size,
            frontierCount: openSet.size,
            pathCost: '—',
          },
        };
      }
    }

    states[currId] = 'visited';
  }

  yield {
    stepIndex: stepIndex++,
    narration: `Frontier is empty — obstacles completely enclose Goal ${goalNode.label}. Remove a wall node to open a 3D corridor.`,
    activeLine: 3,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: closedSet.size,
      frontierCount: 0,
      pathCost: 'Unreachable',
    },
  };
}

export function* runBfsGenerator(
  graph: LatticeGraph,
  startId: string,
  goalId: string
): Generator<AlgorithmStep, void, unknown> {
  const nodeMap: Record<string, Node3D> = {};
  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};

  for (const n of graph.nodes) {
    nodeMap[n.id] = n;
    states[n.id] = 'unvisited';
  }

  const startNode = nodeMap[startId];
  const goalNode = nodeMap[goalId];
  let stepIndex = 0;

  const queue: string[] = [startId];
  const seen = new Set<string>([startId]);
  const explored = new Set<string>();
  const cameFrom: Record<string, string | null> = { [startId]: null };
  const dist: Record<string, number> = { [startId]: 0 };

  states[startId] = 'frontier';
  metrics[startId] = { g: 0 };

  yield {
    stepIndex: stepIndex++,
    narration: `Initializing BFS at Start ${startNode.label}. Placing it into the FIFO queue at distance 0.`,
    activeLine: 1,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: 0,
      frontierCount: queue.length,
      pathCost: '—',
    },
  };

  while (queue.length > 0) {
    const currId = queue.shift()!;
    const currNode = nodeMap[currId];
    states[currId] = 'current';
    const currEdge = cameFrom[currId] ? [edgeKey(cameFrom[currId]!, currId)] : [];

    yield {
      stepIndex: stepIndex++,
      narration: `Dequeued ${currNode.label} from front of queue (layer distance g = ${dist[currId]}). Checking if it is the Goal.`,
      activeLine: 4,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: currEdge,
      pathEdgeIds: [],
      prunedEdgeIds: [],
      telemetry: {
        visitedCount: explored.size,
        frontierCount: queue.length,
        pathCost: '—',
      },
    };

    if (currId === goalId) {
      const { pathNodes, pathEdges } = reconstructPath(cameFrom, goalId);
      for (const pid of pathNodes) {
        states[pid] = 'path';
      }
      yield {
        stepIndex: stepIndex++,
        narration: `Goal ${goalNode.label} found! BFS guarantees the fewest hops: ${pathNodes.length - 1} steps (explored ${explored.size + 1} nodes).`,
        activeLine: 5,
        nodeStates: { ...states },
        nodeMetrics: cloneMetrics(metrics),
        activeEdgeIds: [],
        pathEdgeIds: pathEdges,
        prunedEdgeIds: [],
        telemetry: {
          visitedCount: explored.size + 1,
          frontierCount: queue.length,
          pathCost: `${pathNodes.length - 1} steps`,
        },
      };
      return;
    }

    explored.add(currId);
    const newlyQueued: string[] = [];
    const newEdges: string[] = [];

    for (const nextId of graph.adjacency[currId] || []) {
      if (!seen.has(nextId)) {
        seen.add(nextId);
        cameFrom[nextId] = currId;
        dist[nextId] = dist[currId] + 1;
        metrics[nextId] = { g: dist[nextId] };
        queue.push(nextId);
        states[nextId] = 'frontier';
        newlyQueued.push(nodeMap[nextId].label);
        newEdges.push(edgeKey(currId, nextId));
      }
    }

    if (newlyQueued.length > 0) {
      yield {
        stepIndex: stepIndex++,
        narration: `Discovered ${newlyQueued.length} unvisited neighbor${newlyQueued.length > 1 ? 's' : ''} of ${currNode.label} at distance ${dist[currId] + 1}: ${newlyQueued.join(', ')}. Added to Frontier queue.`,
        activeLine: 10,
        nodeStates: { ...states },
        nodeMetrics: cloneMetrics(metrics),
        activeEdgeIds: newEdges,
        pathEdgeIds: [],
        prunedEdgeIds: [],
        telemetry: {
          visitedCount: explored.size,
          frontierCount: queue.length,
          pathCost: '—',
        },
      };
    }

    states[currId] = 'visited';
  }

  yield {
    stepIndex: stepIndex++,
    narration: `Queue exhausted without reaching Goal ${goalNode.label}. Remove an obstacle node to open a route.`,
    activeLine: 3,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: explored.size,
      frontierCount: 0,
      pathCost: 'Unreachable',
    },
  };
}

export function* runDfsGenerator(
  graph: LatticeGraph,
  startId: string,
  goalId: string
): Generator<AlgorithmStep, void, unknown> {
  const nodeMap: Record<string, Node3D> = {};
  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};

  for (const n of graph.nodes) {
    nodeMap[n.id] = n;
    states[n.id] = 'unvisited';
  }

  const startNode = nodeMap[startId];
  const goalNode = nodeMap[goalId];
  let stepIndex = 0;

  const stack: string[] = [startId];
  const visited = new Set<string>();
  const cameFrom: Record<string, string | null> = { [startId]: null };
  const depthMap: Record<string, number> = { [startId]: 0 };

  states[startId] = 'frontier';
  metrics[startId] = { g: 0 };

  yield {
    stepIndex: stepIndex++,
    narration: `Starting Depth-First Search at ${startNode.label}. Pushed onto the LIFO stack to dive deep into the 3D lattice.`,
    activeLine: 1,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: 0,
      frontierCount: stack.length,
      pathCost: '—',
    },
  };

  while (stack.length > 0) {
    const currId = stack.pop()!;
    if (visited.has(currId)) continue;

    visited.add(currId);
    const currNode = nodeMap[currId];
    states[currId] = 'current';
    const currEdge = cameFrom[currId] ? [edgeKey(cameFrom[currId]!, currId)] : [];

    yield {
      stepIndex: stepIndex++,
      narration: `Popped ${currNode.label} from top of stack (depth ${depthMap[currId] ?? 0}). Visiting and checking for Goal.`,
      activeLine: 5,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: currEdge,
      pathEdgeIds: [],
      prunedEdgeIds: [],
      telemetry: {
        visitedCount: visited.size,
        frontierCount: stack.filter((id) => !visited.has(id)).length,
        pathCost: '—',
      },
    };

    if (currId === goalId) {
      const { pathNodes, pathEdges } = reconstructPath(cameFrom, goalId);
      for (const pid of pathNodes) {
        states[pid] = 'path';
      }
      yield {
        stepIndex: stepIndex++,
        narration: `Goal ${goalNode.label} reached! Found a valid 3D path of ${pathNodes.length - 1} steps (note: DFS does not guarantee the shortest path).`,
        activeLine: 6,
        nodeStates: { ...states },
        nodeMetrics: cloneMetrics(metrics),
        activeEdgeIds: [],
        pathEdgeIds: pathEdges,
        prunedEdgeIds: [],
        telemetry: {
          visitedCount: visited.size,
          frontierCount: stack.filter((id) => !visited.has(id)).length,
          pathCost: `${pathNodes.length - 1} steps`,
        },
      };
      return;
    }

    const pushed: string[] = [];
    const pushedEdges: string[] = [];
    const neighbors = [...(graph.adjacency[currId] || [])].reverse();

    for (const nextId of neighbors) {
      if (!visited.has(nextId)) {
        if (cameFrom[nextId] === undefined) {
          cameFrom[nextId] = currId;
          depthMap[nextId] = (depthMap[currId] ?? 0) + 1;
          metrics[nextId] = { g: depthMap[nextId] };
        }
        stack.push(nextId);
        states[nextId] = 'frontier';
        pushed.push(nodeMap[nextId].label);
        pushedEdges.push(edgeKey(currId, nextId));
      }
    }

    if (pushed.length > 0) {
      yield {
        stepIndex: stepIndex++,
        narration: `Pushed unvisited neighbor${pushed.length > 1 ? 's' : ''} (${pushed.join(', ')}) onto the DFS stack to explore deeper next.`,
        activeLine: 10,
        nodeStates: { ...states },
        nodeMetrics: cloneMetrics(metrics),
        activeEdgeIds: pushedEdges,
        pathEdgeIds: [],
        prunedEdgeIds: [],
        telemetry: {
          visitedCount: visited.size,
          frontierCount: stack.filter((id) => !visited.has(id)).length,
          pathCost: '—',
        },
      };
    }

    states[currId] = 'visited';
  }

  yield {
    stepIndex: stepIndex++,
    narration: `Stack is empty — no unblocked path exists to Goal ${goalNode.label}.`,
    activeLine: 2,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: visited.size,
      frontierCount: 0,
      pathCost: 'Unreachable',
    },
  };
}

export function computeLatticeSteps(
  algorithm: LatticeAlgorithm,
  graph: LatticeGraph,
  startId: string,
  goalId: string
): AlgorithmStep[] {
  const gen =
    algorithm === 'astar'
      ? runAStarGenerator(graph, startId, goalId)
      : algorithm === 'bfs'
      ? runBfsGenerator(graph, startId, goalId)
      : runDfsGenerator(graph, startId, goalId);

  return Array.from(gen);
}
