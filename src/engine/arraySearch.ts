import {
  AlgorithmStep,
  Edge3D,
  Node3D,
  NodeMetrics,
  NodeVisualState,
} from '../types/dsa';

export interface ArrayGraph {
  nodes: Node3D[];
  edges: Edge3D[];
  values: number[];
}

export const DEFAULT_BINARY_SEARCH_VALUES = [
  4, 11, 18, 25, 33, 42, 51, 63, 74, 85, 96,
];

export const DEFAULT_LINEAR_SEARCH_VALUES = [
  29, 14, 67, 8, 45, 92, 31, 54, 19, 76,
];

export const DEFAULT_EXTREMES_VALUES = [
  48, 22, 74, 15, 89, 36, 11, 63, 94, 28,
];

function cloneMetrics(m: Record<string, NodeMetrics>): Record<string, NodeMetrics> {
  const out: Record<string, NodeMetrics> = {};
  for (const k of Object.keys(m)) out[k] = { ...m[k] };
  return out;
}

export function buildArrayPillarGraph(
  prefix: string,
  values: number[]
): ArrayGraph {
  const spacing = values.length > 10 ? 1.24 : 1.36;
  const offset = ((values.length - 1) * spacing) / 2;
  const maxVal = Math.max(...values, 1);
  const minVal = Math.min(...values, 0);
  const span = Math.max(1, maxVal - minVal);
  const baseFloorY = -2.4;

  const nodes: Node3D[] = values.map((val, i) => {
    const normalized = (val - minVal) / span;
    const barHeight = 0.85 + normalized * 3.85;
    const x = i * spacing - offset;
    return {
      id: `${prefix}-${i}`,
      label: `arr[${i}] = ${val}`,
      shortLabel: String(val),
      position: [x, baseFloorY + barHeight / 2, 0],
      role: 'pillar',
      value: val,
      index: i,
      barHeight,
    };
  });

  // Subtle base rail edges connecting consecutive index positions along the floor
  const edges: Edge3D[] = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    edges.push({
      id: `${nodes[i].id}__${nodes[i + 1].id}`,
      from: nodes[i].id,
      to: nodes[i + 1].id,
      fromPos: [nodes[i].position[0], baseFloorY, 0],
      toPos: [nodes[i + 1].position[0], baseFloorY, 0],
    });
  }

  return { nodes, edges, values };
}

// ============================================================================
// 1. BINARY SEARCH (Sorted 3D Array with Low / Mid / High & Half-Pruning)
// ============================================================================
export function* runBinarySearchGenerator(
  graph: ArrayGraph,
  target: number
): Generator<AlgorithmStep, void, unknown> {
  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};

  let low = 0;
  let high = graph.nodes.length - 1;
  let stepIndex = 0;
  let comparisons = 0;
  let prunedCount = 0;

  for (const n of graph.nodes) {
    states[n.id] = 'frontier';
    metrics[n.id] = { score: n.value };
  }
  metrics[graph.nodes[low].id].pointerTag = 'LOW';
  metrics[graph.nodes[high].id].pointerTag = 'HIGH';

  yield {
    stepIndex: stepIndex++,
    narration: `Starting Binary Search for target ${target} across sorted array indices [0..${high}]. Active search range spans all ${graph.nodes.length} bars.`,
    activeLine: 1,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: 0,
      frontierCount: high - low + 1,
      pathCost: `Target ${target}`,
      secondaryLabel: 'Window',
      secondaryValue: `[${low} .. ${high}]`,
    },
  };

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const midNode = graph.nodes[mid];
    comparisons++;

    // Reset states for active window vs pruned outside
    for (let i = 0; i < graph.nodes.length; i++) {
      const id = graph.nodes[i].id;
      metrics[id].pointerTag = undefined;
      if (i < low || i > high) {
        states[id] = 'pruned';
      } else if (i === mid) {
        states[id] = 'current';
      } else {
        states[id] = 'frontier';
      }
    }

    if (low === mid && high === mid) {
      metrics[midNode.id].pointerTag = 'L·MID·H';
    } else {
      metrics[graph.nodes[low].id].pointerTag = low === mid ? 'LOW·MID' : 'LOW';
      metrics[graph.nodes[high].id].pointerTag = high === mid ? 'MID·HIGH' : 'HIGH';
      if (mid !== low && mid !== high) {
        metrics[midNode.id].pointerTag = 'MID';
      }
    }

    const prunedEdges = graph.edges
      .filter((_, idx) => idx < low || idx >= high)
      .map((e) => e.id);

    yield {
      stepIndex: stepIndex++,
      narration: `Checking middle index mid = ${mid} (arr[${mid}] = ${midNode.value}) within window [${low}..${high}]. Comparing ${midNode.value} with target ${target}.`,
      activeLine: 3,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: [],
      pathEdgeIds: [],
      prunedEdgeIds: prunedEdges,
      telemetry: {
        visitedCount: comparisons,
        frontierCount: high - low + 1,
        pathCost: `${comparisons} checks`,
        secondaryLabel: 'Eliminated',
        secondaryValue: `${prunedCount} bars`,
      },
    };

    if (midNode.value === target) {
      states[midNode.id] = 'path';
      metrics[midNode.id].pointerTag = 'FOUND';
      yield {
        stepIndex: stepIndex++,
        narration: `Match found! arr[${mid}] equals target ${target}. Binary Search located it in just ${comparisons} comparison${comparisons === 1 ? '' : 's'} (O(log n)).`,
        activeLine: 5,
        nodeStates: { ...states },
        nodeMetrics: cloneMetrics(metrics),
        activeEdgeIds: [],
        pathEdgeIds: [],
        prunedEdgeIds: prunedEdges,
        telemetry: {
          visitedCount: comparisons,
          frontierCount: 0,
          pathCost: `Found at [${mid}]`,
          secondaryLabel: 'Eliminated',
          secondaryValue: `${prunedCount} bars`,
        },
      };
      return;
    }

    if ((midNode.value ?? 0) < target) {
      const newlyEliminated = mid - low + 1;
      for (let i = low; i <= mid; i++) states[graph.nodes[i].id] = 'pruned';
      prunedCount += newlyEliminated;
      low = mid + 1;

      const updatedPrunedEdges = graph.edges
        .filter((_, idx) => idx < low || idx >= high)
        .map((e) => e.id);

      yield {
        stepIndex: stepIndex++,
        narration: `${midNode.value} < ${target}: target must be to the right! Eliminated indices [${mid - newlyEliminated + 1}..${mid}] and moved LOW → ${low}.`,
        activeLine: 7,
        nodeStates: { ...states },
        nodeMetrics: cloneMetrics(metrics),
        activeEdgeIds: [],
        pathEdgeIds: [],
        prunedEdgeIds: updatedPrunedEdges,
        telemetry: {
          visitedCount: comparisons,
          frontierCount: Math.max(0, high - low + 1),
          pathCost: `${comparisons} checks`,
          secondaryLabel: 'Window',
          secondaryValue: low <= high ? `[${low} .. ${high}]` : 'Empty',
        },
      };
    } else {
      const newlyEliminated = high - mid + 1;
      for (let i = mid; i <= high; i++) states[graph.nodes[i].id] = 'pruned';
      prunedCount += newlyEliminated;
      high = mid - 1;

      const updatedPrunedEdges = graph.edges
        .filter((_, idx) => idx < low || idx >= high)
        .map((e) => e.id);

      yield {
        stepIndex: stepIndex++,
        narration: `${midNode.value} > ${target}: target must be to the left! Eliminated indices [${mid}..${mid + newlyEliminated - 1}] and moved HIGH → ${high}.`,
        activeLine: 9,
        nodeStates: { ...states },
        nodeMetrics: cloneMetrics(metrics),
        activeEdgeIds: [],
        pathEdgeIds: [],
        prunedEdgeIds: updatedPrunedEdges,
        telemetry: {
          visitedCount: comparisons,
          frontierCount: Math.max(0, high - low + 1),
          pathCost: `${comparisons} checks`,
          secondaryLabel: 'Window',
          secondaryValue: low <= high ? `[${low} .. ${high}]` : 'Empty',
        },
      };
    }
  }

  yield {
    stepIndex: stepIndex++,
    narration: `Search window is empty (LOW > HIGH). Target ${target} does not exist in this sorted array after ${comparisons} comparisons.`,
    activeLine: 10,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: graph.edges.map((e) => e.id),
    telemetry: {
      visitedCount: comparisons,
      frontierCount: 0,
      pathCost: 'Not Found',
      secondaryLabel: 'Eliminated',
      secondaryValue: `${graph.nodes.length} bars`,
    },
  };
}

export function computeBinarySearchSteps(
  graph: ArrayGraph,
  target: number
): AlgorithmStep[] {
  return Array.from(runBinarySearchGenerator(graph, target));
}

// ============================================================================
// 2. LINEAR SEARCH (Unsorted 3D Array Sequential Scan)
// ============================================================================
export function* runLinearSearchGenerator(
  graph: ArrayGraph,
  target: number
): Generator<AlgorithmStep, void, unknown> {
  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};
  for (const n of graph.nodes) {
    states[n.id] = 'unvisited';
    metrics[n.id] = { score: n.value };
  }

  let stepIndex = 0;

  yield {
    stepIndex: stepIndex++,
    narration: `Starting Linear Search for target ${target}. Because the array is unsorted, we inspect every bar left-to-right starting at index 0.`,
    activeLine: 1,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: 0,
      frontierCount: graph.nodes.length,
      pathCost: `Target ${target}`,
      secondaryLabel: 'Scanning',
      secondaryValue: 'Index 0',
    },
  };

  for (let i = 0; i < graph.nodes.length; i++) {
    const node = graph.nodes[i];
    for (const n of graph.nodes) metrics[n.id].pointerTag = undefined;
    metrics[node.id].pointerTag = `i = ${i}`;
    states[node.id] = 'current';
    if (i < graph.nodes.length - 1) {
      states[graph.nodes[i + 1].id] = 'frontier';
    }

    yield {
      stepIndex: stepIndex++,
      narration: `Inspecting arr[${i}] = ${node.value}. Comparing ${node.value} against target ${target}.`,
      activeLine: 3,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: i > 0 ? [`${graph.nodes[i - 1].id}__${node.id}`] : [],
      pathEdgeIds: [],
      prunedEdgeIds: [],
      telemetry: {
        visitedCount: i + 1,
        frontierCount: graph.nodes.length - i - 1,
        pathCost: `${i + 1} checks`,
        secondaryLabel: 'Current Bar',
        secondaryValue: `arr[${i}] = ${node.value}`,
      },
    };

    if (node.value === target) {
      states[node.id] = 'path';
      metrics[node.id].pointerTag = 'FOUND';
      yield {
        stepIndex: stepIndex++,
        narration: `Target ${target} found at index [${i}] after ${i + 1} sequential comparison${i === 0 ? '' : 's'}!`,
        activeLine: 4,
        nodeStates: { ...states },
        nodeMetrics: cloneMetrics(metrics),
        activeEdgeIds: [],
        pathEdgeIds: [],
        prunedEdgeIds: [],
        telemetry: {
          visitedCount: i + 1,
          frontierCount: 0,
          pathCost: `Found at [${i}]`,
          secondaryLabel: 'Comparisons',
          secondaryValue: `${i + 1} of ${graph.nodes.length}`,
        },
      };
      return;
    }

    states[node.id] = 'visited';
  }

  yield {
    stepIndex: stepIndex++,
    narration: `Scanned all ${graph.nodes.length} elements from index 0 to ${graph.nodes.length - 1}. Target ${target} is not present in the array.`,
    activeLine: 6,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: graph.nodes.length,
      frontierCount: 0,
      pathCost: 'Not Found',
      secondaryLabel: 'Comparisons',
      secondaryValue: `${graph.nodes.length} (worst case)`,
    },
  };
}

export function computeLinearSearchSteps(
  graph: ArrayGraph,
  target: number
): AlgorithmStep[] {
  return Array.from(runLinearSearchGenerator(graph, target));
}

// ============================================================================
// 3. FIND MINIMUM (MIN) & FIND MAXIMUM (MAX)
// ============================================================================
export function* runFindExtremeGenerator(
  graph: ArrayGraph,
  kind: 'min' | 'max'
): Generator<AlgorithmStep, void, unknown> {
  const isMin = kind === 'min';
  const labelWord = isMin ? 'Minimum' : 'Maximum';
  const shortTag = isMin ? 'MIN' : 'MAX';

  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};
  for (const n of graph.nodes) {
    states[n.id] = 'unvisited';
    metrics[n.id] = { score: n.value };
  }

  let stepIndex = 0;
  let bestIdx = 0;
  let bestVal = graph.nodes[0].value ?? 0;

  states[graph.nodes[0].id] = 'path';
  metrics[graph.nodes[0].id].pointerTag = shortTag;

  yield {
    stepIndex: stepIndex++,
    narration: `Initializing ${labelWord} scan: assuming arr[0] = ${bestVal} is our initial ${shortTag} champion until proven otherwise.`,
    activeLine: 1,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: 1,
      frontierCount: graph.nodes.length - 1,
      pathCost: `${shortTag} = ${bestVal}`,
      secondaryLabel: 'Champion Index',
      secondaryValue: `[0] (${bestVal})`,
    },
  };

  for (let i = 1; i < graph.nodes.length; i++) {
    const node = graph.nodes[i];
    const val = node.value ?? 0;

    for (let k = 0; k < graph.nodes.length; k++) {
      metrics[graph.nodes[k].id].pointerTag = k === bestIdx ? shortTag : undefined;
      if (k === bestIdx) states[graph.nodes[k].id] = 'path';
      else if (k < i) states[graph.nodes[k].id] = 'visited';
      else states[graph.nodes[k].id] = 'unvisited';
    }
    states[node.id] = 'current';
    metrics[node.id].pointerTag = `i=${i}`;

    const isBetter = isMin ? val < bestVal : val > bestVal;

    yield {
      stepIndex: stepIndex++,
      narration: `Comparing arr[${i}] = ${val} against current ${shortTag} (${bestVal} at index [${bestIdx}]). Is ${val} ${isMin ? '<' : '>'} ${bestVal}? ${
        isBetter ? 'Yes — new champion!' : 'No — keep current champion.'
      }`,
      activeLine: 3,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: [`${graph.nodes[i - 1].id}__${node.id}`],
      pathEdgeIds: [],
      prunedEdgeIds: [],
      telemetry: {
        visitedCount: i + 1,
        frontierCount: graph.nodes.length - i - 1,
        pathCost: `${shortTag} = ${bestVal}`,
        secondaryLabel: 'Comparing',
        secondaryValue: `${val} vs ${bestVal}`,
      },
    };

    if (isBetter) {
      states[graph.nodes[bestIdx].id] = 'visited';
      metrics[graph.nodes[bestIdx].id].pointerTag = undefined;
      bestIdx = i;
      bestVal = val;
      states[node.id] = 'path';
      metrics[node.id].pointerTag = `NEW ${shortTag}`;

      yield {
        stepIndex: stepIndex++,
        narration: `Updated ${shortTag} champion! arr[${i}] = ${bestVal} is now the ${
          isMin ? 'lowest' : 'highest'
        } bar seen so far.`,
        activeLine: 5,
        nodeStates: { ...states },
        nodeMetrics: cloneMetrics(metrics),
        activeEdgeIds: [],
        pathEdgeIds: [],
        prunedEdgeIds: [],
        telemetry: {
          visitedCount: i + 1,
          frontierCount: graph.nodes.length - i - 1,
          pathCost: `${shortTag} = ${bestVal}`,
          secondaryLabel: 'Champion Index',
          secondaryValue: `[${bestIdx}] (${bestVal})`,
        },
      };
    } else {
      states[node.id] = 'visited';
    }
  }

  for (let k = 0; k < graph.nodes.length; k++) {
    states[graph.nodes[k].id] = k === bestIdx ? 'path' : 'visited';
    metrics[graph.nodes[k].id].pointerTag = k === bestIdx ? `FINAL ${shortTag}` : undefined;
  }

  yield {
    stepIndex: stepIndex++,
    narration: `${labelWord} scan complete! Global ${labelWord.toLowerCase()} value is ${bestVal} at index [${bestIdx}] after inspecting all ${graph.nodes.length} elements in O(n) time.`,
    activeLine: 7,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: graph.nodes.length,
      frontierCount: 0,
      pathCost: `${shortTag} = ${bestVal}`,
      secondaryLabel: 'Winner',
      secondaryValue: `arr[${bestIdx}] = ${bestVal}`,
    },
  };
}

export function computeFindExtremeSteps(
  graph: ArrayGraph,
  kind: 'min' | 'max'
): AlgorithmStep[] {
  return Array.from(runFindExtremeGenerator(graph, kind));
}
