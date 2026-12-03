import {
  AlgorithmStep,
  Edge3D,
  HeapAlgorithm,
  Node3D,
  NodeMetrics,
  NodeVisualState,
} from '../types/dsa';

export interface HeapGraph {
  nodes: Node3D[];
  edges: Edge3D[];
  values: number[];
}

export const DEFAULT_HEAP_VALUES = [42, 65, 19, 88, 31, 54, 12, 73, 27];

function cloneMetrics(m: Record<string, NodeMetrics>): Record<string, NodeMetrics> {
  const out: Record<string, NodeMetrics> = {};
  for (const k of Object.keys(m)) out[k] = { ...m[k] };
  return out;
}

export function buildHeapGraph(
  values: number[] = DEFAULT_HEAP_VALUES
): HeapGraph {
  // Complete binary tree arranged in 3D tiers along Y with spatial X/Z spread
  const positions: Array<[number, number, number]> = [
    [0, 3.1, 0], // 0: Root
    [-2.9, 1.15, 0.5], // 1: L
    [2.9, 1.15, -0.5], // 2: R
    [-4.3, -0.85, 2.0], // 3: LL
    [-1.4, -0.85, -1.2], // 4: LR
    [1.4, -0.85, 1.2], // 5: RL
    [4.3, -0.85, -2.0], // 6: RR
    [-5.2, -2.8, 3.0], // 7: LLL
    [-3.2, -2.8, 0.9], // 8: LLR
  ];

  const nodes: Node3D[] = values.slice(0, positions.length).map((val, i) => ({
    id: `heap-${i}`,
    label: `Heap[${i}]`,
    shortLabel: String(val),
    position: positions[i],
    role: i === 0 ? 'root' : 'normal',
    value: val,
    index: i,
    depth: Math.floor(Math.log2(i + 1)),
    parentId: i === 0 ? null : `heap-${Math.floor((i - 1) / 2)}`,
    leftId: 2 * i + 1 < values.length ? `heap-${2 * i + 1}` : null,
    rightId: 2 * i + 2 < values.length ? `heap-${2 * i + 2}` : null,
  }));

  const edges: Edge3D[] = [];
  for (let i = 0; i < nodes.length; i++) {
    const leftIdx = 2 * i + 1;
    const rightIdx = 2 * i + 2;
    if (leftIdx < nodes.length) {
      edges.push({
        id: `heap-${i}__heap-${leftIdx}`,
        from: `heap-${i}`,
        to: `heap-${leftIdx}`,
        fromPos: nodes[i].position,
        toPos: nodes[leftIdx].position,
      });
    }
    if (rightIdx < nodes.length) {
      edges.push({
        id: `heap-${i}__heap-${rightIdx}`,
        from: `heap-${i}`,
        to: `heap-${rightIdx}`,
        fromPos: nodes[i].position,
        toPos: nodes[rightIdx].position,
      });
    }
  }

  return { nodes, edges, values: values.slice(0, positions.length) };
}

export function* runHeapBuildGenerator(
  graph: HeapGraph,
  algorithm: HeapAlgorithm
): Generator<AlgorithmStep, void, unknown> {
  const isMin = algorithm === 'min-heap';
  const heapName = isMin ? 'Min-Heap' : 'Max-Heap';
  const targetWord = isMin ? 'smaller' : 'larger';
  const arr = [...graph.values];
  const n = arr.length;

  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};

  const syncMetrics = (highlightTags: Record<number, string> = {}) => {
    for (let i = 0; i < n; i++) {
      const id = `heap-${i}`;
      metrics[id] = {
        score: arr[i],
        heapIndex: i,
        pointerTag: highlightTags[i],
      };
    }
  };

  for (let i = 0; i < n; i++) {
    states[`heap-${i}`] = 'unvisited';
  }
  syncMetrics();

  let stepIndex = 0;
  let swaps = 0;
  let checks = 0;

  yield {
    stepIndex: stepIndex++,
    narration: `Building a 3D ${heapName} bottom-up using Floyd's Heapify. Starting from the last internal parent at index [${Math.floor(n / 2) - 1}] down to the Root [0].`,
    activeLine: 1,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: 0,
      frontierCount: Math.floor(n / 2),
      pathCost: `Root ${arr[0]}`,
      secondaryLabel: 'Swaps',
      secondaryValue: '0',
    },
  };

  for (let start = Math.floor(n / 2) - 1; start >= 0; start--) {
    let curr = start;
    while (true) {
      const left = 2 * curr + 1;
      const right = 2 * curr + 2;
      let best = curr;
      checks++;

      for (let i = 0; i < n; i++) {
        if (states[`heap-${i}`] !== 'visited') states[`heap-${i}`] = 'unvisited';
      }
      states[`heap-${curr}`] = 'current';
      if (left < n) states[`heap-${left}`] = 'frontier';
      if (right < n) states[`heap-${right}`] = 'frontier';

      const activeEdges: string[] = [];
      if (left < n) activeEdges.push(`heap-${curr}__heap-${left}`);
      if (right < n) activeEdges.push(`heap-${curr}__heap-${right}`);

      if (left < n && (isMin ? arr[left] < arr[best] : arr[left] > arr[best])) {
        best = left;
      }
      if (right < n && (isMin ? arr[right] < arr[best] : arr[right] > arr[best])) {
        best = right;
      }

      syncMetrics({
        [curr]: 'parent',
        ...(best !== curr ? { [best]: isMin ? 'min child' : 'max child' } : {}),
      });

      yield {
        stepIndex: stepIndex++,
        narration:
          best !== curr
            ? `Sift-Down at [${curr}] (${arr[curr]}): child [${best}] (${arr[best]}) is ${targetWord} — violates ${heapName} rule, preparing to swap.`
            : `Sift-Down at [${curr}] (${arr[curr]}): already ${targetWord} than its children. Subtree satisfies the ${heapName} property!`,
        activeLine: best !== curr ? 9 : 4,
        nodeStates: { ...states },
        nodeMetrics: cloneMetrics(metrics),
        activeEdgeIds: activeEdges,
        pathEdgeIds: [],
        prunedEdgeIds: [],
        telemetry: {
          visitedCount: checks,
          frontierCount: start + 1,
          pathCost: `Root ${arr[0]}`,
          secondaryLabel: 'Swaps',
          secondaryValue: String(swaps),
        },
      };

      if (best === curr) {
        states[`heap-${curr}`] = 'visited';
        if (left < n) states[`heap-${left}`] = 'visited';
        if (right < n) states[`heap-${right}`] = 'visited';
        break;
      }

      // Perform swap
      const temp = arr[curr];
      arr[curr] = arr[best];
      arr[best] = temp;
      swaps++;

      states[`heap-${curr}`] = 'path';
      states[`heap-${best}`] = 'path';
      syncMetrics({ [curr]: 'swapped', [best]: 'swapped' });

      yield {
        stepIndex: stepIndex++,
        narration: `Swapped [${curr}] and [${best}]: ${arr[curr]} rises up while ${arr[best]} sifts down to index [${best}].`,
        activeLine: 10,
        nodeStates: { ...states },
        nodeMetrics: cloneMetrics(metrics),
        activeEdgeIds: [],
        pathEdgeIds: [`heap-${curr}__heap-${best}`],
        prunedEdgeIds: [],
        telemetry: {
          visitedCount: checks,
          frontierCount: start + 1,
          pathCost: `Root ${arr[0]}`,
          secondaryLabel: 'Swaps',
          secondaryValue: String(swaps),
        },
      };

      states[`heap-${curr}`] = 'visited';
      curr = best;
    }
  }

  for (let i = 0; i < n; i++) {
    states[`heap-${i}`] = i === 0 ? 'path' : 'visited';
  }
  syncMetrics({ [0]: isMin ? 'GLOBAL MIN' : 'GLOBAL MAX' });

  yield {
    stepIndex: stepIndex++,
    narration: `${heapName} complete in ${swaps} swap${swaps === 1 ? '' : 's'}! The root guarantees O(1) access to the ${
      isMin ? 'minimum' : 'maximum'
    } value (${arr[0]}).`,
    activeLine: 2,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: graph.edges.map((e) => e.id),
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: checks,
      frontierCount: 0,
      pathCost: `Root = ${arr[0]}`,
      secondaryLabel: 'Total Swaps',
      secondaryValue: String(swaps),
    },
  };
}

export function computeHeapSteps(
  algorithm: HeapAlgorithm,
  graph: HeapGraph
): AlgorithmStep[] {
  return Array.from(runHeapBuildGenerator(graph, algorithm));
}
