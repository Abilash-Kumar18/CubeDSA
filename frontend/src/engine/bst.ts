import {
  AlgorithmStep,
  BstAlgorithm,
  Edge3D,
  Node3D,
  NodeMetrics,
  NodeVisualState,
} from '../types/dsa';

export interface BstGraph {
  nodes: Node3D[];
  edges: Edge3D[];
  rootId: string;
  nodeMap: Record<string, Node3D>;
}

// Balanced 15-node dataset for a rich 4-level 3D Binary Search Tree
export const DEFAULT_BST_VALUES = [
  50, 25, 75, 12, 37, 62, 88, 6, 18, 31, 44, 56, 68, 81, 95,
];

interface RawBstNode {
  id: string;
  value: number;
  depth: number;
  parentId: string | null;
  left: RawBstNode | null;
  right: RawBstNode | null;
  position: [number, number, number];
}

function insertRaw(
  root: RawBstNode | null,
  value: number,
  depth: number,
  parentId: string | null,
  parentPos: [number, number, number],
  side: -1 | 0 | 1
): RawBstNode {
  if (!root) {
    // 3D spatial layout: Y descends by depth, alternating X/Z spread with subtle twist
    // so branches fan cleanly in 3D space without colliding from any viewing angle.
    let x = 0;
    let y = 3.2 - depth * 2.05;
    let z = 0;

    if (depth === 1) {
      x = side * 3.3;
      z = side * 0.55;
    } else if (depth === 2) {
      x = parentPos[0] + side * 1.65;
      z = parentPos[2] + side * 2.15;
    } else if (depth === 3) {
      x = parentPos[0] + side * 1.25;
      z = parentPos[2] - side * 0.95;
    } else if (depth > 3) {
      const spread = Math.max(0.7, 1.4 / (depth - 1));
      x = parentPos[0] + side * spread;
      z = parentPos[2] + (depth % 2 === 0 ? side : -side) * spread * 0.8;
    }

    return {
      id: `bst-${value}`,
      value,
      depth,
      parentId,
      left: null,
      right: null,
      position: [x, y, z],
    };
  }

  if (value < root.value) {
    root.left = insertRaw(root.left, value, depth + 1, root.id, root.position, -1);
  } else if (value > root.value) {
    root.right = insertRaw(root.right, value, depth + 1, root.id, root.position, 1);
  }
  return root;
}

export function buildBstGraph(values: number[] = DEFAULT_BST_VALUES): BstGraph {
  let root: RawBstNode | null = null;
  for (const v of values) {
    root = insertRaw(root, v, 0, null, [0, 3.2, 0], 0);
  }

  const nodes: Node3D[] = [];
  const edges: Edge3D[] = [];
  const nodeMap: Record<string, Node3D> = {};

  function collect(node: RawBstNode | null) {
    if (!node) return;
    const n3d: Node3D = {
      id: node.id,
      label: `Node ${node.value}`,
      shortLabel: String(node.value),
      position: node.position,
      role: node.depth === 0 ? 'root' : 'normal',
      value: node.value,
      depth: node.depth,
      parentId: node.parentId,
      leftId: node.left?.id ?? null,
      rightId: node.right?.id ?? null,
    };
    nodes.push(n3d);
    nodeMap[n3d.id] = n3d;

    if (node.left) {
      edges.push({
        id: `${node.id}__${node.left.id}`,
        from: node.id,
        to: node.left.id,
        fromPos: node.position,
        toPos: node.left.position,
      });
      collect(node.left);
    }
    if (node.right) {
      edges.push({
        id: `${node.id}__${node.right.id}`,
        from: node.id,
        to: node.right.id,
        fromPos: node.position,
        toPos: node.right.position,
      });
      collect(node.right);
    }
  }

  collect(root);
  return {
    nodes,
    edges,
    rootId: root ? root.id : '',
    nodeMap,
  };
}

function collectSubtreeIds(
  nodeId: string | null | undefined,
  nodeMap: Record<string, Node3D>,
  nodesOut: string[],
  edgesOut: string[]
) {
  if (!nodeId) return;
  const node = nodeMap[nodeId];
  if (!node) return;
  nodesOut.push(nodeId);
  if (node.leftId) {
    edgesOut.push(`${nodeId}__${node.leftId}`);
    collectSubtreeIds(node.leftId, nodeMap, nodesOut, edgesOut);
  }
  if (node.rightId) {
    edgesOut.push(`${nodeId}__${node.rightId}`);
    collectSubtreeIds(node.rightId, nodeMap, nodesOut, edgesOut);
  }
}

export function* runBstSearchGenerator(
  graph: BstGraph,
  targetValue: number
): Generator<AlgorithmStep, void, unknown> {
  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};
  for (const n of graph.nodes) {
    states[n.id] = 'unvisited';
    metrics[n.id] = { score: n.value };
  }

  let stepIndex = 0;
  let currId: string | null = graph.rootId;
  const visitedPathNodes: string[] = [];
  const visitedPathEdges: string[] = [];
  const prunedEdges = new Set<string>();
  let prunedNodesCount = 0;

  states[graph.rootId] = 'frontier';
  yield {
    stepIndex: stepIndex++,
    narration: `Starting BST Search for target value ${targetValue}. Beginning at the Root node (${graph.nodeMap[graph.rootId].value}).`,
    activeLine: 1,
    nodeStates: { ...states },
    nodeMetrics: { ...metrics },
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: 0,
      frontierCount: 1,
      pathCost: `Target ${targetValue}`,
      secondaryLabel: 'Eliminated',
      secondaryValue: '0 nodes',
    },
  };

  while (currId) {
    const curr: Node3D = graph.nodeMap[currId];
    states[currId] = 'current';
    visitedPathNodes.push(currId);

    yield {
      stepIndex: stepIndex++,
      narration: `Comparing target ${targetValue} against Node ${curr.value} at depth ${curr.depth}.`,
      activeLine: 3,
      nodeStates: { ...states },
      nodeMetrics: { ...metrics },
      activeEdgeIds: [...visitedPathEdges],
      pathEdgeIds: [],
      prunedEdgeIds: Array.from(prunedEdges),
      telemetry: {
        visitedCount: visitedPathNodes.length,
        frontierCount: 1,
        pathCost: `${visitedPathNodes.length} compares`,
        secondaryLabel: 'Eliminated',
        secondaryValue: `${prunedNodesCount} nodes`,
      },
    };

    if (targetValue === curr.value) {
      for (const pid of visitedPathNodes) {
        states[pid] = 'path';
      }
      yield {
        stepIndex: stepIndex++,
        narration: `Match found! Target ${targetValue} equals Node ${curr.value}. Located in just ${visitedPathNodes.length} comparison${visitedPathNodes.length > 1 ? 's' : ''}, skipping ${prunedNodesCount} nodes.`,
        activeLine: 4,
        nodeStates: { ...states },
        nodeMetrics: { ...metrics },
        activeEdgeIds: [],
        pathEdgeIds: [...visitedPathEdges],
        prunedEdgeIds: Array.from(prunedEdges),
        telemetry: {
          visitedCount: visitedPathNodes.length,
          frontierCount: 0,
          pathCost: `Found (${targetValue})`,
          secondaryLabel: 'Eliminated',
          secondaryValue: `${prunedNodesCount} nodes`,
        },
      };
      return;
    }

    states[currId] = 'visited';

    const currValue = curr.value ?? 0;
    if (targetValue < currValue) {
      if (curr.rightId) {
        const subNodes: string[] = [];
        const subEdges: string[] = [`${curr.id}__${curr.rightId}`];
        collectSubtreeIds(curr.rightId, graph.nodeMap, subNodes, subEdges);
        for (const sid of subNodes) states[sid] = 'pruned';
        for (const eid of subEdges) prunedEdges.add(eid);
        prunedNodesCount += subNodes.length;
      }

      if (curr.leftId) {
        states[curr.leftId] = 'frontier';
        visitedPathEdges.push(`${curr.id}__${curr.leftId}`);
      }

      yield {
        stepIndex: stepIndex++,
        narration: `${targetValue} < ${curr.value} — target is smaller, so we turn down the Left branch${curr.rightId ? ' and eliminate the entire Right subtree' : ''}.`,
        activeLine: 7,
        nodeStates: { ...states },
        nodeMetrics: { ...metrics },
        activeEdgeIds: curr.leftId ? [`${curr.id}__${curr.leftId}`] : [],
        pathEdgeIds: [],
        prunedEdgeIds: Array.from(prunedEdges),
        telemetry: {
          visitedCount: visitedPathNodes.length,
          frontierCount: curr.leftId ? 1 : 0,
          pathCost: `${visitedPathNodes.length} compares`,
          secondaryLabel: 'Eliminated',
          secondaryValue: `${prunedNodesCount} nodes`,
        },
      };

      currId = curr.leftId ?? null;
    } else {
      if (curr.leftId) {
        const subNodes: string[] = [];
        const subEdges: string[] = [`${curr.id}__${curr.leftId}`];
        collectSubtreeIds(curr.leftId, graph.nodeMap, subNodes, subEdges);
        for (const sid of subNodes) states[sid] = 'pruned';
        for (const eid of subEdges) prunedEdges.add(eid);
        prunedNodesCount += subNodes.length;
      }

      if (curr.rightId) {
        states[curr.rightId] = 'frontier';
        visitedPathEdges.push(`${curr.id}__${curr.rightId}`);
      }

      yield {
        stepIndex: stepIndex++,
        narration: `${targetValue} > ${curr.value} — target is larger, so we turn down the Right branch${curr.leftId ? ' and eliminate the entire Left subtree' : ''}.`,
        activeLine: 10,
        nodeStates: { ...states },
        nodeMetrics: { ...metrics },
        activeEdgeIds: curr.rightId ? [`${curr.id}__${curr.rightId}`] : [],
        pathEdgeIds: [],
        prunedEdgeIds: Array.from(prunedEdges),
        telemetry: {
          visitedCount: visitedPathNodes.length,
          frontierCount: curr.rightId ? 1 : 0,
          pathCost: `${visitedPathNodes.length} compares`,
          secondaryLabel: 'Eliminated',
          secondaryValue: `${prunedNodesCount} nodes`,
        },
      };

      currId = curr.rightId ?? null;
    }
  }

  yield {
    stepIndex: stepIndex++,
    narration: `Reached an empty child pointer — value ${targetValue} does not exist in this Binary Search Tree after ${visitedPathNodes.length} comparisons.`,
    activeLine: 11,
    nodeStates: { ...states },
    nodeMetrics: { ...metrics },
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: Array.from(prunedEdges),
    telemetry: {
      visitedCount: visitedPathNodes.length,
      frontierCount: 0,
      pathCost: 'Not Found',
      secondaryLabel: 'Eliminated',
      secondaryValue: `${prunedNodesCount} nodes`,
    },
  };
}

export function* runBstInOrderGenerator(
  graph: BstGraph
): Generator<AlgorithmStep, void, unknown> {
  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};
  for (const n of graph.nodes) {
    states[n.id] = 'unvisited';
    metrics[n.id] = { score: n.value };
  }

  let stepIndex = 0;
  const output: number[] = [];
  const callStack: string[] = [];

  yield {
    stepIndex: stepIndex++,
    narration: `Starting In-Order Traversal (Left → Root → Right). Every node will be visited in strictly ascending sorted order.`,
    activeLine: 1,
    nodeStates: { ...states },
    nodeMetrics: { ...metrics },
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: 0,
      frontierCount: 1,
      pathCost: '0 / 15',
      secondaryLabel: 'Sorted Output',
      secondaryValue: '[ ]',
    },
  };

  function* traverse(nodeId: string | null | undefined, incomingEdge?: string): Generator<AlgorithmStep, void, unknown> {
    if (!nodeId) return;
    const node = graph.nodeMap[nodeId];
    callStack.push(nodeId);
    states[nodeId] = 'frontier';

    if (node.leftId) {
      yield {
        stepIndex: stepIndex++,
        narration: `At Node ${node.value}: pausing to explore its smaller Left child (${graph.nodeMap[node.leftId].value}) first.`,
        activeLine: 4,
        nodeStates: { ...states },
        nodeMetrics: { ...metrics },
        activeEdgeIds: [`${nodeId}__${node.leftId}`],
        pathEdgeIds: [],
        prunedEdgeIds: [],
        telemetry: {
          visitedCount: output.length,
          frontierCount: callStack.length,
          pathCost: `${output.length} / ${graph.nodes.length}`,
          secondaryLabel: 'Sorted Output',
          secondaryValue: output.length ? output.slice(-6).join(', ') : '[ ]',
        },
      };
      yield* traverse(node.leftId, `${nodeId}__${node.leftId}`);
    }

    // Visit current node
    states[nodeId] = 'current';
    output.push(node.value!);
    metrics[nodeId] = { score: node.value, visitOrder: output.length };

    yield {
      stepIndex: stepIndex++,
      narration: `Recording Node ${node.value} (#${output.length} in sorted order). Left subtree is complete.`,
      activeLine: 6,
      nodeStates: { ...states },
      nodeMetrics: { ...metrics },
      activeEdgeIds: incomingEdge ? [incomingEdge] : [],
      pathEdgeIds: [],
      prunedEdgeIds: [],
      telemetry: {
        visitedCount: output.length,
        frontierCount: callStack.length,
        pathCost: `${output.length} / ${graph.nodes.length}`,
        secondaryLabel: 'Sorted Output',
        secondaryValue: output.slice(-6).join(', '),
      },
    };

    states[nodeId] = 'visited';

    if (node.rightId) {
      yield {
        stepIndex: stepIndex++,
        narration: `Moving from Node ${node.value} down to its larger Right child (${graph.nodeMap[node.rightId].value}).`,
        activeLine: 8,
        nodeStates: { ...states },
        nodeMetrics: { ...metrics },
        activeEdgeIds: [`${nodeId}__${node.rightId}`],
        pathEdgeIds: [],
        prunedEdgeIds: [],
        telemetry: {
          visitedCount: output.length,
          frontierCount: callStack.length,
          pathCost: `${output.length} / ${graph.nodes.length}`,
          secondaryLabel: 'Sorted Output',
          secondaryValue: output.slice(-6).join(', '),
        },
      };
      yield* traverse(node.rightId, `${nodeId}__${node.rightId}`);
    }

    callStack.pop();
  }

  yield* traverse(graph.rootId);

  for (const n of graph.nodes) {
    states[n.id] = 'path';
  }
  yield {
    stepIndex: stepIndex++,
    narration: `In-Order Traversal complete! All ${output.length} values extracted in ascending order: ${output.join(' → ')}.`,
    activeLine: 6,
    nodeStates: { ...states },
    nodeMetrics: { ...metrics },
    activeEdgeIds: [],
    pathEdgeIds: graph.edges.map((e) => e.id),
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: output.length,
      frontierCount: 0,
      pathCost: `${output.length} sorted`,
      secondaryLabel: 'Sorted Output',
      secondaryValue: `${output[0]} … ${output[output.length - 1]}`,
    },
  };
}

export function computeBstSteps(
  algorithm: BstAlgorithm,
  graph: BstGraph,
  targetValue: number
): AlgorithmStep[] {
  const gen =
    algorithm === 'bst-search'
      ? runBstSearchGenerator(graph, targetValue)
      : runBstInOrderGenerator(graph);
  return Array.from(gen);
}
