import {
  AlgorithmStep,
  DoublyLLAlgorithm,
  Edge3D,
  Node3D,
  NodeMetrics,
  NodeVisualState,
  QueueAlgorithm,
  SinglyLLAlgorithm,
  StackAlgorithm,
} from '../types/dsa';

export interface LinearGraph {
  nodes: Node3D[];
  edges: Edge3D[];
  values: number[];
}

export const DEFAULT_SLL_VALUES = [14, 27, 42, 58, 73, 89, 95];
export const DEFAULT_DLL_VALUES = [12, 24, 39, 55, 68, 84];
export const DEFAULT_STACK_VALUES = [15, 32, 47, 64, 81, 93];
export const DEFAULT_QUEUE_VALUES = [10, 25, 40, 55, 70, 85];

function cloneMetrics(m: Record<string, NodeMetrics>): Record<string, NodeMetrics> {
  const out: Record<string, NodeMetrics> = {};
  for (const k of Object.keys(m)) out[k] = { ...m[k] };
  return out;
}

// ============================================================================
// 1. SINGLY LINKED LIST (Forward next -> pointers in 3D)
// ============================================================================
export function buildSinglyLinkedListGraph(
  values: number[] = DEFAULT_SLL_VALUES
): LinearGraph {
  const spacing = 2.05;
  const offset = ((values.length - 1) * spacing) / 2;
  const nodes: Node3D[] = values.map((val, i) => {
    const x = i * spacing - offset;
    // Gentle Z wave gives sculptural 3D depth when orbiting
    const z = Math.sin((i / Math.max(1, values.length - 1)) * Math.PI) * 0.9 - 0.3;
    return {
      id: `sll-${i}`,
      label: `Node[${i}] = ${val}`,
      shortLabel: String(val),
      position: [x, 0, z],
      role: i === 0 ? 'head' : i === values.length - 1 ? 'tail' : 'normal',
      value: val,
      index: i,
    };
  });

  const edges: Edge3D[] = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    edges.push({
      id: `${nodes[i].id}__${nodes[i + 1].id}`,
      from: nodes[i].id,
      to: nodes[i + 1].id,
      fromPos: nodes[i].position,
      toPos: nodes[i + 1].position,
      directed: true,
      directionHint: 'next',
    });
  }

  return { nodes, edges, values };
}

function* runSllSearchGenerator(
  graph: LinearGraph,
  target: number
): Generator<AlgorithmStep, void, unknown> {
  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};
  for (const n of graph.nodes) {
    states[n.id] = 'unvisited';
    metrics[n.id] = { score: n.value };
  }

  let stepIndex = 0;
  const traversedEdges: string[] = [];
  const head = graph.nodes[0];

  states[head.id] = 'frontier';
  metrics[head.id].pointerTag = 'HEAD / curr';

  yield {
    stepIndex: stepIndex++,
    narration: `Starting Singly Linked List search for ${target}. Initializing pointer curr at HEAD (${head.value}).`,
    activeLine: 1,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: 0,
      frontierCount: 1,
      pathCost: `Target ${target}`,
      secondaryLabel: 'Pointer',
      secondaryValue: 'HEAD → [0]',
    },
  };

  for (let i = 0; i < graph.nodes.length; i++) {
    const node = graph.nodes[i];
    for (const n of graph.nodes) {
      metrics[n.id].pointerTag = n.index === 0 ? 'HEAD' : undefined;
    }
    metrics[node.id].pointerTag = i === 0 ? 'HEAD · curr' : 'curr';
    states[node.id] = 'current';

    yield {
      stepIndex: stepIndex++,
      narration: `Checking Node[${i}] with value ${node.value}. Does ${node.value} equal target ${target}?`,
      activeLine: 4,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: traversedEdges.slice(-1),
      pathEdgeIds: [],
      prunedEdgeIds: [],
      telemetry: {
        visitedCount: i + 1,
        frontierCount: i < graph.nodes.length - 1 ? 1 : 0,
        pathCost: `${i + 1} hops`,
        secondaryLabel: 'Current Value',
        secondaryValue: String(node.value),
      },
    };

    if (node.value === target) {
      for (let p = 0; p <= i; p++) states[graph.nodes[p].id] = 'path';
      metrics[node.id].pointerTag = 'FOUND';
      yield {
        stepIndex: stepIndex++,
        narration: `Match found! Target ${target} is stored at Node[${i}] after following ${i} next → pointer${i === 1 ? '' : 's'}.`,
        activeLine: 5,
        nodeStates: { ...states },
        nodeMetrics: cloneMetrics(metrics),
        activeEdgeIds: [],
        pathEdgeIds: [...traversedEdges],
        prunedEdgeIds: [],
        telemetry: {
          visitedCount: i + 1,
          frontierCount: 0,
          pathCost: `Found at [${i}]`,
          secondaryLabel: 'Pointer Hops',
          secondaryValue: `${i} links`,
        },
      };
      return;
    }

    states[node.id] = 'visited';
    if (i < graph.nodes.length - 1) {
      const nextNode = graph.nodes[i + 1];
      const edgeId = `${node.id}__${nextNode.id}`;
      traversedEdges.push(edgeId);
      states[nextNode.id] = 'frontier';
      metrics[nextNode.id].pointerTag = 'next';

      yield {
        stepIndex: stepIndex++,
        narration: `${node.value} ≠ ${target}. Advancing curr = curr.next along the forward link to Node[${i + 1}] (${nextNode.value}).`,
        activeLine: 6,
        nodeStates: { ...states },
        nodeMetrics: cloneMetrics(metrics),
        activeEdgeIds: [edgeId],
        pathEdgeIds: [],
        prunedEdgeIds: [],
        telemetry: {
          visitedCount: i + 1,
          frontierCount: 1,
          pathCost: `${i + 1} hops`,
          secondaryLabel: 'Next Link',
          secondaryValue: `${node.value} → ${nextNode.value}`,
        },
      };
    }
  }

  yield {
    stepIndex: stepIndex++,
    narration: `Reached NULL after tail node (${graph.nodes[graph.nodes.length - 1].value}). Target ${target} is not in this Singly Linked List.`,
    activeLine: 8,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: graph.nodes.length,
      frontierCount: 0,
      pathCost: 'Not Found',
      secondaryLabel: 'Reached',
      secondaryValue: 'NULL',
    },
  };
}

function* runSllReverseGenerator(
  graph: LinearGraph
): Generator<AlgorithmStep, void, unknown> {
  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};
  for (const n of graph.nodes) {
    states[n.id] = 'unvisited';
    metrics[n.id] = { score: n.value };
  }

  let stepIndex = 0;
  const reversedEdges: string[] = [];

  metrics[graph.nodes[0].id].pointerTag = 'curr';
  states[graph.nodes[0].id] = 'frontier';

  yield {
    stepIndex: stepIndex++,
    narration: `Initializing in-place Singly Linked List reversal: prev = NULL, curr = HEAD (${graph.nodes[0].value}).`,
    activeLine: 1,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: 0,
      frontierCount: graph.nodes.length,
      pathCost: '0 reversed',
      secondaryLabel: 'Pointers',
      secondaryValue: 'prev=NULL, curr=[0]',
    },
  };

  for (let i = 0; i < graph.nodes.length; i++) {
    const curr = graph.nodes[i];
    const prev = i > 0 ? graph.nodes[i - 1] : null;
    const next = i < graph.nodes.length - 1 ? graph.nodes[i + 1] : null;

    for (const n of graph.nodes) metrics[n.id].pointerTag = undefined;
    if (prev) metrics[prev.id].pointerTag = 'prev';
    metrics[curr.id].pointerTag = 'curr';
    if (next) {
      metrics[next.id].pointerTag = 'nextTemp';
      states[next.id] = 'frontier';
    }
    states[curr.id] = 'current';

    const brokenEdge = next ? [`${curr.id}__${next.id}`] : [];
    const newBackEdge = prev ? `${prev.id}__${curr.id}` : null;
    if (newBackEdge) reversedEdges.push(newBackEdge);

    yield {
      stepIndex: stepIndex++,
      narration: prev
        ? `Saved nextTemp = ${next ? next.value : 'NULL'}. Redirecting ${curr.value}.next to point backward to prev (${prev.value}).`
        : `Saved nextTemp = ${next ? next.value : 'NULL'}. Redirecting old HEAD (${curr.value}).next to NULL — it becomes the new TAIL.`,
      activeLine: 4,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: brokenEdge,
      pathEdgeIds: [...reversedEdges],
      prunedEdgeIds: [],
      telemetry: {
        visitedCount: i + 1,
        frontierCount: graph.nodes.length - i - 1,
        pathCost: `${i + 1} / ${graph.nodes.length}`,
        secondaryLabel: 'New Link',
        secondaryValue: `${curr.value} → ${prev ? prev.value : 'NULL'}`,
      },
    };

    states[curr.id] = 'visited';
  }

  for (const n of graph.nodes) {
    states[n.id] = 'path';
    metrics[n.id].pointerTag = undefined;
  }
  const newHead = graph.nodes[graph.nodes.length - 1];
  metrics[newHead.id].pointerTag = 'NEW HEAD';
  metrics[graph.nodes[0].id].pointerTag = 'NEW TAIL';

  yield {
    stepIndex: stepIndex++,
    narration: `Reversal complete! HEAD now points to ${newHead.value}, and the list reads ${[...graph.values].reverse().join(' → ')} → NULL.`,
    activeLine: 7,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: graph.edges.map((e) => e.id),
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: graph.nodes.length,
      frontierCount: 0,
      pathCost: `New Head ${newHead.value}`,
      secondaryLabel: 'Reversed',
      secondaryValue: [...graph.values].reverse().slice(0, 5).join('→') + '…',
    },
  };
}

function* runSllTraverseGenerator(
  graph: LinearGraph
): Generator<AlgorithmStep, void, unknown> {
  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};
  for (const n of graph.nodes) {
    states[n.id] = 'unvisited';
    metrics[n.id] = { score: n.value };
  }

  let stepIndex = 0;
  const output: number[] = [];
  const pathEdges: string[] = [];

  for (let i = 0; i < graph.nodes.length; i++) {
    const node = graph.nodes[i];
    for (const n of graph.nodes) metrics[n.id].pointerTag = undefined;
    metrics[node.id].pointerTag = i === 0 ? 'HEAD · curr' : 'curr';
    states[node.id] = 'current';
    output.push(node.value!);
    metrics[node.id].visitOrder = output.length;

    if (i > 0) {
      pathEdges.push(`${graph.nodes[i - 1].id}__${node.id}`);
    }
    if (i < graph.nodes.length - 1) {
      states[graph.nodes[i + 1].id] = 'frontier';
    }

    yield {
      stepIndex: stepIndex++,
      narration: `Visiting Node[${i}] (${node.value}) and appending it to the traversal output. ${
        i < graph.nodes.length - 1
          ? `Following next → pointer to ${graph.nodes[i + 1].value}.`
          : 'next pointer is NULL — reached end of list.'
      }`,
      activeLine: 4,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: i < graph.nodes.length - 1 ? [`${node.id}__${graph.nodes[i + 1].id}`] : [],
      pathEdgeIds: [...pathEdges],
      prunedEdgeIds: [],
      telemetry: {
        visitedCount: output.length,
        frontierCount: graph.nodes.length - output.length,
        pathCost: `${output.length} / ${graph.nodes.length}`,
        secondaryLabel: 'Output',
        secondaryValue: output.join(' → '),
      },
    };
    states[node.id] = 'visited';
  }

  for (const n of graph.nodes) states[n.id] = 'path';
  yield {
    stepIndex: stepIndex++,
    narration: `Traversal finished! Visited all ${output.length} linked nodes in O(n) linear time: ${output.join(' → ')} → NULL.`,
    activeLine: 6,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: graph.edges.map((e) => e.id),
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: output.length,
      frontierCount: 0,
      pathCost: `${output.length} nodes`,
      secondaryLabel: 'Complete',
      secondaryValue: `${output[0]} … ${output[output.length - 1]}`,
    },
  };
}

export function computeSinglyLinkedListSteps(
  algorithm: SinglyLLAlgorithm,
  graph: LinearGraph,
  target: number
): AlgorithmStep[] {
  if (algorithm === 'sll-reverse') return Array.from(runSllReverseGenerator(graph));
  if (algorithm === 'sll-traverse') return Array.from(runSllTraverseGenerator(graph));
  return Array.from(runSllSearchGenerator(graph, target));
}

// ============================================================================
// 2. DOUBLY LINKED LIST (Dual prev <-> next bidirectional pointers in 3D)
// ============================================================================
export function buildDoublyLinkedListGraph(
  values: number[] = DEFAULT_DLL_VALUES
): LinearGraph {
  const spacing = 2.25;
  const offset = ((values.length - 1) * spacing) / 2;
  const nodes: Node3D[] = values.map((val, i) => ({
    id: `dll-${i}`,
    label: `Node[${i}] = ${val}`,
    shortLabel: String(val),
    position: [i * spacing - offset, 0, Math.cos((i / Math.max(1, values.length - 1)) * Math.PI) * 0.55],
    role: i === 0 ? 'head' : i === values.length - 1 ? 'tail' : 'normal',
    value: val,
    index: i,
  }));

  const edges: Edge3D[] = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i];
    const b = nodes[i + 1];
    // Upper rail: forward next ->
    edges.push({
      id: `next__${a.id}__${b.id}`,
      from: a.id,
      to: b.id,
      fromPos: [a.position[0], a.position[1] + 0.24, a.position[2]],
      toPos: [b.position[0], b.position[1] + 0.24, b.position[2]],
      directed: true,
      directionHint: 'next',
    });
    // Lower rail: backward <- prev
    edges.push({
      id: `prev__${b.id}__${a.id}`,
      from: b.id,
      to: a.id,
      fromPos: [b.position[0], b.position[1] - 0.24, b.position[2]],
      toPos: [a.position[0], a.position[1] - 0.24, a.position[2]],
      directed: true,
      directionHint: 'prev',
    });
  }

  return { nodes, edges, values };
}

function* runDllBidirSearchGenerator(
  graph: LinearGraph,
  target: number
): Generator<AlgorithmStep, void, unknown> {
  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};
  for (const n of graph.nodes) {
    states[n.id] = 'unvisited';
    metrics[n.id] = { score: n.value };
  }

  let stepIndex = 0;
  let left = 0;
  let right = graph.nodes.length - 1;
  let visitedCount = 0;

  metrics[graph.nodes[left].id].pointerTag = 'HEAD · L';
  metrics[graph.nodes[right].id].pointerTag = 'TAIL · R';
  states[graph.nodes[left].id] = 'frontier';
  states[graph.nodes[right].id] = 'frontier';

  yield {
    stepIndex: stepIndex++,
    narration: `Starting Two-End Doubly Linked Search for ${target}. Pointer L starts at HEAD (${graph.nodes[left].value}) and pointer R starts at TAIL (${graph.nodes[right].value}).`,
    activeLine: 1,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: 0,
      frontierCount: 2,
      pathCost: `Target ${target}`,
      secondaryLabel: 'Active Pointers',
      secondaryValue: `L=[${left}], R=[${right}]`,
    },
  };

  while (left <= right) {
    const leftNode = graph.nodes[left];
    const rightNode = graph.nodes[right];

    for (const n of graph.nodes) metrics[n.id].pointerTag = undefined;
    metrics[leftNode.id].pointerTag = left === right ? 'L = R' : 'L (next→)';
    metrics[rightNode.id].pointerTag = left === right ? 'L = R' : 'R (←prev)';

    states[leftNode.id] = 'current';
    states[rightNode.id] = 'current';
    visitedCount += left === right ? 1 : 2;

    const activeEdges: string[] = [];
    if (left > 0) activeEdges.push(`next__${graph.nodes[left - 1].id}__${leftNode.id}`);
    if (right < graph.nodes.length - 1) {
      activeEdges.push(`prev__${graph.nodes[right + 1].id}__${rightNode.id}`);
    }

    yield {
      stepIndex: stepIndex++,
      narration:
        left === right
          ? `Pointers met at middle Node[${left}] (${leftNode.value}). Comparing ${leftNode.value} with target ${target}.`
          : `Simultaneously inspecting L = Node[${left}] (${leftNode.value}) and R = Node[${right}] (${rightNode.value}) against target ${target}.`,
      activeLine: 3,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: activeEdges,
      pathEdgeIds: [],
      prunedEdgeIds: [],
      telemetry: {
        visitedCount,
        frontierCount: Math.max(0, right - left - 1),
        pathCost: `${visitedCount} checked`,
        secondaryLabel: 'Pointers',
        secondaryValue: `L=[${left}] · R=[${right}]`,
      },
    };

    if (leftNode.value === target || rightNode.value === target) {
      const hitIdx = leftNode.value === target ? left : right;
      const hitFromLeft = leftNode.value === target;
      const winEdges: string[] = [];
      if (hitFromLeft) {
        for (let i = 0; i <= hitIdx; i++) states[graph.nodes[i].id] = 'path';
        for (let i = 0; i < hitIdx; i++) {
          winEdges.push(`next__${graph.nodes[i].id}__${graph.nodes[i + 1].id}`);
        }
      } else {
        for (let i = graph.nodes.length - 1; i >= hitIdx; i--) {
          states[graph.nodes[i].id] = 'path';
        }
        for (let i = graph.nodes.length - 1; i > hitIdx; i--) {
          winEdges.push(`prev__${graph.nodes[i].id}__${graph.nodes[i - 1].id}`);
        }
      }
      metrics[graph.nodes[hitIdx].id].pointerTag = 'FOUND';

      yield {
        stepIndex: stepIndex++,
        narration: `Target ${target} found at Node[${hitIdx}] via the ${
          hitFromLeft ? 'HEAD → next' : 'TAIL → prev'
        } pointer! Bidirectional links cut worst-case hops in half.`,
        activeLine: hitFromLeft ? 3 : 4,
        nodeStates: { ...states },
        nodeMetrics: cloneMetrics(metrics),
        activeEdgeIds: [],
        pathEdgeIds: winEdges,
        prunedEdgeIds: [],
        telemetry: {
          visitedCount,
          frontierCount: 0,
          pathCost: `Found at [${hitIdx}]`,
          secondaryLabel: 'Direction',
          secondaryValue: hitFromLeft ? 'HEAD → next' : 'TAIL → prev',
        },
      };
      return;
    }

    states[leftNode.id] = 'visited';
    states[rightNode.id] = 'visited';

    left++;
    right--;
    if (left <= right) {
      states[graph.nodes[left].id] = 'frontier';
      states[graph.nodes[right].id] = 'frontier';
    }
  }

  yield {
    stepIndex: stepIndex++,
    narration: `Left and Right pointers crossed without finding ${target}. Target does not exist in this Doubly Linked List.`,
    activeLine: 7,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: graph.nodes.length,
      frontierCount: 0,
      pathCost: 'Not Found',
      secondaryLabel: 'Checked',
      secondaryValue: 'All nodes',
    },
  };
}

function* runDllWalkGenerator(
  graph: LinearGraph
): Generator<AlgorithmStep, void, unknown> {
  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};
  for (const n of graph.nodes) {
    states[n.id] = 'unvisited';
    metrics[n.id] = { score: n.value };
  }

  let stepIndex = 0;
  const forwardEdges: string[] = [];

  // Phase 1: Forward walk HEAD -> TAIL via upper next rail
  for (let i = 0; i < graph.nodes.length; i++) {
    const node = graph.nodes[i];
    for (const n of graph.nodes) metrics[n.id].pointerTag = undefined;
    metrics[node.id].pointerTag = 'next →';
    states[node.id] = 'current';
    if (i > 0) forwardEdges.push(`next__${graph.nodes[i - 1].id}__${node.id}`);

    yield {
      stepIndex: stepIndex++,
      narration: `Forward Pass (upper next → rail): Visiting Node[${i}] = ${node.value}.`,
      activeLine: 3,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: forwardEdges.slice(-1),
      pathEdgeIds: [...forwardEdges],
      prunedEdgeIds: [],
      telemetry: {
        visitedCount: i + 1,
        frontierCount: graph.nodes.length - i - 1,
        pathCost: `Fwd ${i + 1}/${graph.nodes.length}`,
        secondaryLabel: 'Active Rail',
        secondaryValue: 'Upper next →',
      },
    };
    states[node.id] = 'visited';
  }

  // Phase 2: Backward walk TAIL -> HEAD via lower prev rail
  const backwardEdges: string[] = [];
  for (let i = graph.nodes.length - 1; i >= 0; i--) {
    const node = graph.nodes[i];
    for (const n of graph.nodes) metrics[n.id].pointerTag = undefined;
    metrics[node.id].pointerTag = '← prev';
    states[node.id] = 'current';
    if (i < graph.nodes.length - 1) {
      backwardEdges.push(`prev__${graph.nodes[i + 1].id}__${node.id}`);
    }

    yield {
      stepIndex: stepIndex++,
      narration: `Backward Pass (lower ← prev rail): Walking back to Node[${i}] = ${node.value} using its prev pointer.`,
      activeLine: 7,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: backwardEdges.slice(-1),
      pathEdgeIds: [...backwardEdges],
      prunedEdgeIds: [],
      telemetry: {
        visitedCount: graph.nodes.length * 2 - i,
        frontierCount: i,
        pathCost: `Rev ${graph.nodes.length - i}/${graph.nodes.length}`,
        secondaryLabel: 'Active Rail',
        secondaryValue: 'Lower ← prev',
      },
    };
    states[node.id] = 'path';
  }

  yield {
    stepIndex: stepIndex++,
    narration: `Bidirectional walk complete! Every node was traversed forward via next → and backward via ← prev in O(n) time.`,
    activeLine: 8,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: graph.edges.map((e) => e.id),
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: graph.nodes.length * 2,
      frontierCount: 0,
      pathCost: 'Round-Trip Done',
      secondaryLabel: 'Links Used',
      secondaryValue: 'next → & ← prev',
    },
  };
}

export function computeDoublyLinkedListSteps(
  algorithm: DoublyLLAlgorithm,
  graph: LinearGraph,
  target: number
): AlgorithmStep[] {
  if (algorithm === 'dll-walk') return Array.from(runDllWalkGenerator(graph));
  return Array.from(runDllBidirSearchGenerator(graph, target));
}

// ============================================================================
// 3. STACK (LIFO — Vertical 3D Tower)
// ============================================================================
export function buildStackGraph(
  values: number[] = DEFAULT_STACK_VALUES
): LinearGraph {
  const spacing = 1.08;
  const baseY = -((values.length - 1) * spacing) / 2;
  const nodes: Node3D[] = values.map((val, i) => ({
    id: `stack-${i}`,
    label: `Slot[${i}] = ${val}`,
    shortLabel: String(val),
    position: [0, baseY + i * spacing, 0],
    role: i === values.length - 1 ? 'top' : 'normal',
    value: val,
    index: i,
  }));

  const edges: Edge3D[] = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    edges.push({
      id: `${nodes[i].id}__${nodes[i + 1].id}`,
      from: nodes[i].id,
      to: nodes[i + 1].id,
      fromPos: nodes[i].position,
      toPos: nodes[i + 1].position,
    });
  }

  return { nodes, edges, values };
}

function* runStackOpsGenerator(
  graph: LinearGraph
): Generator<AlgorithmStep, void, unknown> {
  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};
  for (const n of graph.nodes) {
    states[n.id] = 'pruned'; // Dimmed until pushed onto stack
    metrics[n.id] = { score: n.value };
  }

  let stepIndex = 0;
  let activeHeight = 0;

  yield {
    stepIndex: stepIndex++,
    narration: `Stack is empty (height = 0). Elements are always added to and removed from the TOP (Last-In, First-Out).`,
    activeLine: 1,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: graph.edges.map((e) => e.id),
    telemetry: {
      visitedCount: 0,
      frontierCount: 0,
      pathCost: 'Empty',
      secondaryLabel: 'TOP Element',
      secondaryValue: 'None',
    },
  };

  // Push all items onto stack
  for (let i = 0; i < graph.nodes.length; i++) {
    const node = graph.nodes[i];
    for (let k = 0; k < i; k++) {
      states[graph.nodes[k].id] = 'visited';
      metrics[graph.nodes[k].id].pointerTag = undefined;
    }
    states[node.id] = 'current';
    metrics[node.id].pointerTag = 'TOP (Push)';
    activeHeight = i + 1;

    const activeEdges = i > 0 ? [`${graph.nodes[i - 1].id}__${node.id}`] : [];
    const prunedEdges = graph.edges.slice(i).map((e) => e.id);

    yield {
      stepIndex: stepIndex++,
      narration: `PUSH(${node.value}): Placed ${node.value} onto the TOP of the 3D Stack at index [${i}] in O(1) time. Stack size is now ${activeHeight}.`,
      activeLine: 3,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: activeEdges,
      pathEdgeIds: [],
      prunedEdgeIds: prunedEdges,
      telemetry: {
        visitedCount: activeHeight,
        frontierCount: activeHeight,
        pathCost: `Size ${activeHeight}`,
        secondaryLabel: 'TOP Element',
        secondaryValue: String(node.value),
      },
    };
  }

  // Peek top element
  const topIdx = graph.nodes.length - 1;
  states[graph.nodes[topIdx].id] = 'path';
  metrics[graph.nodes[topIdx].id].pointerTag = 'PEEK / TOP';

  yield {
    stepIndex: stepIndex++,
    narration: `PEEK(): Inspecting the TOP element (${graph.nodes[topIdx].value}) in O(1) without removing it. Next POP must remove ${graph.nodes[topIdx].value} first!`,
    activeLine: 4,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: graph.nodes.length,
      frontierCount: activeHeight,
      pathCost: `Top = ${graph.nodes[topIdx].value}`,
      secondaryLabel: 'Operation',
      secondaryValue: 'PEEK (O(1))',
    },
  };

  // Pop top 2 items to demonstrate LIFO
  const popCount = Math.min(2, graph.nodes.length - 1);
  for (let p = 0; p < popCount; p++) {
    const idx = graph.nodes.length - 1 - p;
    const popped = graph.nodes[idx];
    states[popped.id] = 'pruned';
    metrics[popped.id].pointerTag = 'POPPED';
    activeHeight--;

    const newTop = graph.nodes[idx - 1];
    states[newTop.id] = 'current';
    metrics[newTop.id].pointerTag = 'NEW TOP';

    const prunedEdges = graph.edges.slice(idx - 1).map((e) => e.id);

    yield {
      stepIndex: stepIndex++,
      narration: `POP() → ${popped.value}: Removed the most recently pushed slab (${popped.value}) from the TOP. New TOP is now ${newTop.value}.`,
      activeLine: 6,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: [],
      pathEdgeIds: [],
      prunedEdgeIds: prunedEdges,
      telemetry: {
        visitedCount: graph.nodes.length + p + 1,
        frontierCount: activeHeight,
        pathCost: `Popped ${popped.value}`,
        secondaryLabel: 'TOP Element',
        secondaryValue: String(newTop.value),
      },
    };
  }

  // Final highlight of remaining stack
  const finalTopIdx = activeHeight - 1;
  for (let i = 0; i < activeHeight; i++) {
    states[graph.nodes[i].id] = i === finalTopIdx ? 'path' : 'visited';
  }
  const finalEdges = graph.edges.slice(0, Math.max(0, finalTopIdx)).map((e) => e.id);
  const finalPrunedEdges = graph.edges.slice(Math.max(0, finalTopIdx)).map((e) => e.id);

  yield {
    stepIndex: stepIndex++,
    narration: `LIFO demonstration complete! ${activeHeight} items remain in the stack, with ${graph.nodes[finalTopIdx].value} sitting at TOP.`,
    activeLine: 8,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: finalEdges,
    prunedEdgeIds: finalPrunedEdges,
    telemetry: {
      visitedCount: graph.nodes.length + popCount,
      frontierCount: activeHeight,
      pathCost: `Size ${activeHeight}`,
      secondaryLabel: 'TOP Element',
      secondaryValue: String(graph.nodes[finalTopIdx].value),
    },
  };
}

function* runStackSearchGenerator(
  graph: LinearGraph,
  target: number
): Generator<AlgorithmStep, void, unknown> {
  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};
  for (const n of graph.nodes) {
    states[n.id] = 'unvisited';
    metrics[n.id] = { score: n.value };
  }

  let stepIndex = 0;
  let checked = 0;

  for (let i = graph.nodes.length - 1; i >= 0; i--) {
    const node = graph.nodes[i];
    for (const n of graph.nodes) metrics[n.id].pointerTag = undefined;
    metrics[node.id].pointerTag = i === graph.nodes.length - 1 ? 'TOP · curr' : 'curr';
    states[node.id] = 'current';
    checked++;

    yield {
      stepIndex: stepIndex++,
      narration: `Inspecting Stack level [${i}] from top down: value is ${node.value}. Comparing against target ${target}.`,
      activeLine: 3,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: i < graph.nodes.length - 1 ? [`${node.id}__${graph.nodes[i + 1].id}`] : [],
      pathEdgeIds: [],
      prunedEdgeIds: [],
      telemetry: {
        visitedCount: checked,
        frontierCount: i,
        pathCost: `${checked} pops deep`,
        secondaryLabel: 'Inspecting',
        secondaryValue: String(node.value),
      },
    };

    if (node.value === target) {
      states[node.id] = 'path';
      metrics[node.id].pointerTag = 'FOUND';
      yield {
        stepIndex: stepIndex++,
        narration: `Target ${target} located at Stack slot [${i}] (${checked - 1} element${checked - 1 === 1 ? '' : 's'} beneath TOP).`,
        activeLine: 4,
        nodeStates: { ...states },
        nodeMetrics: cloneMetrics(metrics),
        activeEdgeIds: [],
        pathEdgeIds: [],
        prunedEdgeIds: [],
        telemetry: {
          visitedCount: checked,
          frontierCount: 0,
          pathCost: `Found at [${i}]`,
          secondaryLabel: 'Depth from TOP',
          secondaryValue: `${checked - 1}`,
        },
      };
      return;
    }

    states[node.id] = 'visited';
  }

  yield {
    stepIndex: stepIndex++,
    narration: `Reached the bottom of the Stack — target ${target} was not found.`,
    activeLine: 6,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: checked,
      frontierCount: 0,
      pathCost: 'Not Found',
      secondaryLabel: 'Checked',
      secondaryValue: `${checked} slabs`,
    },
  };
}

export function computeStackSteps(
  algorithm: StackAlgorithm,
  graph: LinearGraph,
  target: number
): AlgorithmStep[] {
  if (algorithm === 'stack-search') return Array.from(runStackSearchGenerator(graph, target));
  return Array.from(runStackOpsGenerator(graph));
}

// ============================================================================
// 4. QUEUE (FIFO — Horizontal 3D Channel)
// ============================================================================
export function buildQueueGraph(
  values: number[] = DEFAULT_QUEUE_VALUES
): LinearGraph {
  const spacing = 2.05;
  const offset = ((values.length - 1) * spacing) / 2;
  const nodes: Node3D[] = values.map((val, i) => ({
    id: `queue-${i}`,
    label: `Queue[${i}] = ${val}`,
    shortLabel: String(val),
    position: [i * spacing - offset, 0, 0],
    role: i === 0 ? 'front' : i === values.length - 1 ? 'rear' : 'normal',
    value: val,
    index: i,
  }));

  const edges: Edge3D[] = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    edges.push({
      id: `${nodes[i].id}__${nodes[i + 1].id}`,
      from: nodes[i].id,
      to: nodes[i + 1].id,
      fromPos: nodes[i].position,
      toPos: nodes[i + 1].position,
      directed: true,
      directionHint: 'next',
    });
  }

  return { nodes, edges, values };
}

function* runQueueOpsGenerator(
  graph: LinearGraph
): Generator<AlgorithmStep, void, unknown> {
  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};
  for (const n of graph.nodes) {
    states[n.id] = 'pruned';
    metrics[n.id] = { score: n.value };
  }

  let stepIndex = 0;
  let front = 0;
  let rear = -1;

  yield {
    stepIndex: stepIndex++,
    narration: `Queue starts empty. Items always ENQUEUE at the REAR (right) and DEQUEUE from the FRONT (left) — First-In, First-Out.`,
    activeLine: 1,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: graph.edges.map((e) => e.id),
    telemetry: {
      visitedCount: 0,
      frontierCount: 0,
      pathCost: 'Empty',
      secondaryLabel: 'FRONT / REAR',
      secondaryValue: 'None',
    },
  };

  // Enqueue all items at REAR
  for (let i = 0; i < graph.nodes.length; i++) {
    rear = i;
    const node = graph.nodes[i];
    for (let k = 0; k < i; k++) {
      states[graph.nodes[k].id] = 'visited';
      metrics[graph.nodes[k].id].pointerTag = k === front ? 'FRONT' : undefined;
    }
    states[node.id] = 'current';
    metrics[node.id].pointerTag = i === front ? 'FRONT · REAR' : 'REAR (Enq)';

    const prunedEdges = graph.edges.slice(i).map((e) => e.id);
    const activeEdges = i > 0 ? [`${graph.nodes[i - 1].id}__${node.id}`] : [];

    yield {
      stepIndex: stepIndex++,
      narration: `ENQUEUE(${node.value}): Added ${node.value} at the REAR (slot [${i}]) in O(1) time. Queue now holds ${rear - front + 1} item${rear - front === 0 ? '' : 's'}.`,
      activeLine: 4,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: activeEdges,
      pathEdgeIds: [],
      prunedEdgeIds: prunedEdges,
      telemetry: {
        visitedCount: i + 1,
        frontierCount: rear - front + 1,
        pathCost: `Size ${rear - front + 1}`,
        secondaryLabel: 'FRONT → REAR',
        secondaryValue: `${graph.nodes[front].value} → ${node.value}`,
      },
    };
  }

  // Dequeue oldest 2 items from FRONT
  const dequeueCount = Math.min(2, graph.nodes.length - 1);
  for (let d = 0; d < dequeueCount; d++) {
    const served = graph.nodes[front];
    states[served.id] = 'pruned';
    metrics[served.id].pointerTag = 'DEQUEUED';
    front++;

    for (let k = front; k <= rear; k++) {
      states[graph.nodes[k].id] = k === front ? 'current' : 'visited';
      metrics[graph.nodes[k].id].pointerTag =
        k === front ? 'NEW FRONT' : k === rear ? 'REAR' : undefined;
    }

    const prunedEdges = graph.edges.slice(0, front).map((e) => e.id);

    yield {
      stepIndex: stepIndex++,
      narration: `DEQUEUE() → ${served.value}: Served the oldest waiting element (${served.value}) from FRONT in O(1). FRONT advances to ${graph.nodes[front].value}.`,
      activeLine: 6,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: [],
      pathEdgeIds: [],
      prunedEdgeIds: prunedEdges,
      telemetry: {
        visitedCount: graph.nodes.length + d + 1,
        frontierCount: rear - front + 1,
        pathCost: `Served ${served.value}`,
        secondaryLabel: 'FRONT → REAR',
        secondaryValue: `${graph.nodes[front].value} → ${graph.nodes[rear].value}`,
      },
    };
  }

  const remainingEdges: string[] = [];
  for (let k = front; k <= rear; k++) {
    states[graph.nodes[k].id] = 'path';
    if (k < rear) remainingEdges.push(`${graph.nodes[k].id}__${graph.nodes[k + 1].id}`);
  }

  yield {
    stepIndex: stepIndex++,
    narration: `FIFO demonstration complete! ${rear - front + 1} items remain queued from FRONT (${graph.nodes[front].value}) to REAR (${graph.nodes[rear].value}).`,
    activeLine: 8,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: remainingEdges,
    prunedEdgeIds: graph.edges.slice(0, front).map((e) => e.id),
    telemetry: {
      visitedCount: graph.nodes.length + dequeueCount,
      frontierCount: rear - front + 1,
      pathCost: `Size ${rear - front + 1}`,
      secondaryLabel: 'FRONT → REAR',
      secondaryValue: `${graph.nodes[front].value} → ${graph.nodes[rear].value}`,
    },
  };
}

function* runQueueSearchGenerator(
  graph: LinearGraph,
  target: number
): Generator<AlgorithmStep, void, unknown> {
  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};
  for (const n of graph.nodes) {
    states[n.id] = 'unvisited';
    metrics[n.id] = { score: n.value };
  }

  let stepIndex = 0;
  for (let i = 0; i < graph.nodes.length; i++) {
    const node = graph.nodes[i];
    for (const n of graph.nodes) metrics[n.id].pointerTag = undefined;
    metrics[node.id].pointerTag = i === 0 ? 'FRONT · curr' : 'curr';
    states[node.id] = 'current';

    yield {
      stepIndex: stepIndex++,
      narration: `Checking Queue slot [${i}] from FRONT toward REAR: value is ${node.value}. Comparing with target ${target}.`,
      activeLine: 3,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: i > 0 ? [`${graph.nodes[i - 1].id}__${node.id}`] : [],
      pathEdgeIds: [],
      prunedEdgeIds: [],
      telemetry: {
        visitedCount: i + 1,
        frontierCount: graph.nodes.length - i - 1,
        pathCost: `Slot [${i}]`,
        secondaryLabel: 'Inspecting',
        secondaryValue: String(node.value),
      },
    };

    if (node.value === target) {
      states[node.id] = 'path';
      metrics[node.id].pointerTag = 'FOUND';
      yield {
        stepIndex: stepIndex++,
        narration: `Found target ${target} at position [${i}] in the Queue (${i} element${i === 1 ? '' : 's'} behind FRONT).`,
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
          secondaryLabel: 'Position',
          secondaryValue: `#${i + 1} in line`,
        },
      };
      return;
    }

    states[node.id] = 'visited';
  }

  yield {
    stepIndex: stepIndex++,
    narration: `Reached REAR of Queue without finding target ${target}.`,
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
      secondaryLabel: 'Scanned',
      secondaryValue: `${graph.nodes.length} slots`,
    },
  };
}

export function computeQueueSteps(
  algorithm: QueueAlgorithm,
  graph: LinearGraph,
  target: number
): AlgorithmStep[] {
  if (algorithm === 'queue-search') return Array.from(runQueueSearchGenerator(graph, target));
  return Array.from(runQueueOpsGenerator(graph));
}
