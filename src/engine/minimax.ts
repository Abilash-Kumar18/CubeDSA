import {
  AlgorithmStep,
  Edge3D,
  MinimaxAlgorithm,
  Node3D,
  NodeMetrics,
  NodeVisualState,
} from '../types/dsa';

export interface MinimaxGraph {
  nodes: Node3D[];
  edges: Edge3D[];
  rootId: string;
  nodeMap: Record<string, Node3D>;
}

// Carefully chosen 12 leaf utility scores that trigger clear, instructive Alpha-Beta cutoffs
export const DEFAULT_MINIMAX_LEAVES = [3, 12, 8, 2, 4, 6, 14, 5, 2, 9, 1, 7];

export function buildMinimaxGraph(
  leafValues: number[] = DEFAULT_MINIMAX_LEAVES
): MinimaxGraph {
  const nodes: Node3D[] = [];
  const edges: Edge3D[] = [];
  const nodeMap: Record<string, Node3D> = {};

  // Depth 0: Root (MAX)
  const rootId = 'mm-root';
  const rootNode: Node3D = {
    id: rootId,
    label: 'Root (MAX)',
    shortLabel: 'MAX',
    position: [0, 3.3, 0],
    role: 'max',
    depth: 0,
    parentId: null,
    childrenIds: [],
  };
  nodes.push(rootNode);
  nodeMap[rootId] = rootNode;

  // Depth 1: 3 MIN nodes arranged radially around Y-axis
  const branchNames = ['A', 'B', 'C'];
  const minRadius = 3.1;
  const max2Radius = 4.7;
  const leafRadius = 5.65;

  let leafCounter = 0;

  for (let i = 0; i < 3; i++) {
    const baseAngle = (i * Math.PI * 2) / 3 - Math.PI / 2;
    const minId = `mm-min-${i}`;
    const minPos: [number, number, number] = [
      Math.cos(baseAngle) * minRadius,
      1.1,
      Math.sin(baseAngle) * minRadius,
    ];

    const minNode: Node3D = {
      id: minId,
      label: `Branch ${branchNames[i]} (MIN)`,
      shortLabel: `MIN ${branchNames[i]}`,
      position: minPos,
      role: 'min',
      depth: 1,
      parentId: rootId,
      childrenIds: [],
    };
    nodes.push(minNode);
    nodeMap[minId] = minNode;
    rootNode.childrenIds!.push(minId);
    edges.push({
      id: `${rootId}__${minId}`,
      from: rootId,
      to: minId,
      fromPos: rootNode.position,
      toPos: minPos,
    });

    // Depth 2: 2 MAX nodes per MIN node
    for (let j = 0; j < 2; j++) {
      const subAngle = baseAngle + (j === 0 ? -0.38 : 0.38);
      const maxId = `mm-max-${i}-${j}`;
      const maxPos: [number, number, number] = [
        Math.cos(subAngle) * max2Radius,
        -1.05,
        Math.sin(subAngle) * max2Radius,
      ];

      const maxNode: Node3D = {
        id: maxId,
        label: `Node ${branchNames[i]}${j + 1} (MAX)`,
        shortLabel: `${branchNames[i]}${j + 1}`,
        position: maxPos,
        role: 'max',
        depth: 2,
        parentId: minId,
        childrenIds: [],
      };
      nodes.push(maxNode);
      nodeMap[maxId] = maxNode;
      minNode.childrenIds!.push(maxId);
      edges.push({
        id: `${minId}__${maxId}`,
        from: minId,
        to: maxId,
        fromPos: minPos,
        toPos: maxPos,
      });

      // Depth 3: 2 LEAF utility nodes per Depth-2 MAX node
      for (let k = 0; k < 2; k++) {
        const leafAngle = subAngle + (k === 0 ? -0.19 : 0.19);
        const leafIdx = leafCounter++;
        const val = leafValues[leafIdx] ?? 0;
        const leafId = `mm-leaf-${leafIdx}`;
        const leafPos: [number, number, number] = [
          Math.cos(leafAngle) * leafRadius,
          -3.1,
          Math.sin(leafAngle) * leafRadius,
        ];

        const leafNode: Node3D = {
          id: leafId,
          label: `Leaf ${branchNames[i]}${j + 1}-${k + 1} (${val})`,
          shortLabel: String(val),
          position: leafPos,
          role: 'leaf',
          depth: 3,
          parentId: maxId,
          value: val,
          leafIndex: leafIdx,
          childrenIds: [],
        };
        nodes.push(leafNode);
        nodeMap[leafId] = leafNode;
        maxNode.childrenIds!.push(leafId);
        edges.push({
          id: `${maxId}__${leafId}`,
          from: maxId,
          to: leafId,
          fromPos: maxPos,
          toPos: leafPos,
        });
      }
    }
  }

  return { nodes, edges, rootId, nodeMap };
}

function fmtBound(v: number): string {
  if (v === Infinity) return '+∞';
  if (v === -Infinity) return '-∞';
  return String(v);
}

function cloneMetrics(metrics: Record<string, NodeMetrics>): Record<string, NodeMetrics> {
  const copy: Record<string, NodeMetrics> = {};
  for (const k of Object.keys(metrics)) {
    copy[k] = { ...metrics[k] };
  }
  return copy;
}

function markSubtreePruned(
  nodeId: string,
  nodeMap: Record<string, Node3D>,
  states: Record<string, NodeVisualState>,
  prunedEdges: Set<string>,
  parentId?: string
): number {
  let count = 1;
  states[nodeId] = 'pruned';
  if (parentId) {
    prunedEdges.add(`${parentId}__${nodeId}`);
  }
  const node = nodeMap[nodeId];
  for (const cid of node.childrenIds || []) {
    count += markSubtreePruned(cid, nodeMap, states, prunedEdges, nodeId);
  }
  return count;
}

export function* runMinimaxGenerator(
  graph: MinimaxGraph,
  useAlphaBeta: boolean
): Generator<AlgorithmStep, void, unknown> {
  const states: Record<string, NodeVisualState> = {};
  const metrics: Record<string, NodeMetrics> = {};
  for (const n of graph.nodes) {
    states[n.id] = 'unvisited';
    if (n.role === 'leaf') {
      metrics[n.id] = { score: n.value };
    }
  }

  let stepIndex = 0;
  let evaluatedCount = 0;
  let prunedCount = 0;
  const prunedEdges = new Set<string>();
  const bestChildMap: Record<string, string | null> = {};
  const activeStack: string[] = [];

  yield {
    stepIndex: stepIndex++,
    narration: useAlphaBeta
      ? 'Starting Minimax with Alpha-Beta Pruning at Root (MAX). Initial bounds: α = -∞ (best MAX can guarantee), β = +∞ (best MIN can force).'
      : 'Starting Standard Minimax at Root (MAX). Every branch and leaf will be evaluated without pruning.',
    activeLine: 1,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: [],
    prunedEdgeIds: [],
    telemetry: {
      visitedCount: 0,
      frontierCount: 1,
      pathCost: 'Evaluating…',
      secondaryLabel: 'Pruned Nodes',
      secondaryValue: '0',
    },
  };

  function* search(
    nodeId: string,
    alpha: number,
    beta: number,
    isMax: boolean,
    parentEdge?: string
  ): Generator<AlgorithmStep, number, unknown> {
    const node = graph.nodeMap[nodeId];
    activeStack.push(nodeId);
    states[nodeId] = 'current';
    evaluatedCount++;

    if (useAlphaBeta) {
      metrics[nodeId] = { ...metrics[nodeId], alpha, beta };
    }

    if (node.role === 'leaf') {
      const leafScore = node.value ?? 0;
      metrics[nodeId] = { score: leafScore, ...(useAlphaBeta ? { alpha, beta } : {}) };
      yield {
        stepIndex: stepIndex++,
        narration: `Evaluated ${node.label}: terminal utility score is ${leafScore}. Returning ${leafScore} up to ${graph.nodeMap[node.parentId!].label}.`,
        activeLine: 2,
        nodeStates: { ...states },
        nodeMetrics: cloneMetrics(metrics),
        activeEdgeIds: parentEdge ? [parentEdge] : [],
        pathEdgeIds: [],
        prunedEdgeIds: Array.from(prunedEdges),
        telemetry: {
          visitedCount: evaluatedCount,
          frontierCount: activeStack.length,
          pathCost: `Leaf ${leafScore}`,
          secondaryLabel: 'Pruned Nodes',
          secondaryValue: String(prunedCount),
        },
      };
      states[nodeId] = 'visited';
      activeStack.pop();
      return leafScore;
    }

    yield {
      stepIndex: stepIndex++,
      narration: useAlphaBeta
        ? `Entering ${node.label} (${isMax ? 'wants highest score' : 'wants lowest score'}) with window α = ${fmtBound(alpha)}, β = ${fmtBound(beta)}.`
        : `Entering ${node.label} (${isMax ? 'MAX chooses highest child' : 'MIN chooses lowest child'}).`,
      activeLine: isMax ? 3 : useAlphaBeta ? 9 : 8,
      nodeStates: { ...states },
      nodeMetrics: cloneMetrics(metrics),
      activeEdgeIds: parentEdge ? [parentEdge] : [],
      pathEdgeIds: [],
      prunedEdgeIds: Array.from(prunedEdges),
      telemetry: {
        visitedCount: evaluatedCount,
        frontierCount: activeStack.length,
        pathCost:
          metrics[graph.rootId]?.score !== undefined
            ? `Best ${metrics[graph.rootId].score}`
            : 'Evaluating…',
        secondaryLabel: 'Pruned Nodes',
        secondaryValue: String(prunedCount),
      },
    };

    const children = node.childrenIds || [];
    for (const cid of children) {
      if (states[cid] === 'unvisited') states[cid] = 'frontier';
    }

    let best = isMax ? -Infinity : Infinity;
    let bestChild: string | null = null;
    let localAlpha = alpha;
    let localBeta = beta;

    for (let idx = 0; idx < children.length; idx++) {
      const childId = children[idx];
      const edgeId = `${nodeId}__${childId}`;
      states[nodeId] = 'frontier';

      const val: number = yield* search(
        childId,
        localAlpha,
        localBeta,
        !isMax,
        edgeId
      );

      states[nodeId] = 'current';
      if (isMax) {
        if (val > best) {
          best = val;
          bestChild = childId;
        }
        if (useAlphaBeta) {
          localAlpha = Math.max(localAlpha, best);
        }
      } else {
        if (val < best) {
          best = val;
          bestChild = childId;
        }
        if (useAlphaBeta) {
          localBeta = Math.min(localBeta, best);
        }
      }

      metrics[nodeId] = {
        score: best,
        ...(useAlphaBeta ? { alpha: localAlpha, beta: localBeta } : {}),
      };
      bestChildMap[nodeId] = bestChild;

      yield {
        stepIndex: stepIndex++,
        narration: useAlphaBeta
          ? `${node.label} received ${val} from ${graph.nodeMap[childId].shortLabel}. Updated best = ${best} (α = ${fmtBound(localAlpha)}, β = ${fmtBound(localBeta)}).`
          : `${node.label} received ${val} from ${graph.nodeMap[childId].shortLabel}. Current best is ${best}.`,
        activeLine: isMax
          ? useAlphaBeta
            ? 7
            : 6
          : useAlphaBeta
          ? 13
          : 11,
        nodeStates: { ...states },
        nodeMetrics: cloneMetrics(metrics),
        activeEdgeIds: [edgeId],
        pathEdgeIds: [],
        prunedEdgeIds: Array.from(prunedEdges),
        telemetry: {
          visitedCount: evaluatedCount,
          frontierCount: activeStack.length,
          pathCost:
            metrics[graph.rootId]?.score !== undefined
              ? `Best ${metrics[graph.rootId].score}`
              : `Best ${best}`,
          secondaryLabel: 'Pruned Nodes',
          secondaryValue: String(prunedCount),
        },
      };

      // Alpha-Beta Cutoff Check
      if (useAlphaBeta && localBeta <= localAlpha && idx < children.length - 1) {
        const skippedNames: string[] = [];
        for (let r = idx + 1; r < children.length; r++) {
          const skipId = children[r];
          skippedNames.push(graph.nodeMap[skipId].shortLabel || skipId);
          prunedCount += markSubtreePruned(
            skipId,
            graph.nodeMap,
            states,
            prunedEdges,
            nodeId
          );
        }

        yield {
          stepIndex: stepIndex++,
          narration: `Alpha-Beta Cutoff at ${node.label}! β (${fmtBound(localBeta)}) ≤ α (${fmtBound(localAlpha)}), so ${isMax ? 'MIN' : 'MAX'} above would never pick this branch. Pruned ${skippedNames.join(', ')} and its subtree.`,
          activeLine: isMax ? 8 : 14,
          nodeStates: { ...states },
          nodeMetrics: cloneMetrics(metrics),
          activeEdgeIds: [],
          pathEdgeIds: [],
          prunedEdgeIds: Array.from(prunedEdges),
          telemetry: {
            visitedCount: evaluatedCount,
            frontierCount: activeStack.length,
            pathCost:
              metrics[graph.rootId]?.score !== undefined
                ? `Best ${metrics[graph.rootId].score}`
                : `Best ${best}`,
            secondaryLabel: 'Pruned Nodes',
            secondaryValue: String(prunedCount),
          },
        };
        break;
      }
    }

    states[nodeId] = 'visited';
    activeStack.pop();
    return best;
  }

  const optimalScore: number = yield* search(
    graph.rootId,
    -Infinity,
    Infinity,
    true
  );

  // Highlight optimal principal variation path from root to winning leaf
  const pathNodes: string[] = [];
  const pathEdges: string[] = [];
  let cursor: string | null = graph.rootId;
  while (cursor) {
    pathNodes.push(cursor);
    const nextCursor: string | null = bestChildMap[cursor] ?? null;
    if (nextCursor) {
      pathEdges.push(`${cursor}__${nextCursor}`);
    }
    cursor = nextCursor;
  }

  for (const pid of pathNodes) {
    states[pid] = 'path';
  }

  yield {
    stepIndex: stepIndex++,
    narration: useAlphaBeta
      ? `Optimal strategy found! Root (MAX) secures a guaranteed score of ${optimalScore} via ${pathNodes.map((id) => graph.nodeMap[id].shortLabel).join(' → ')}, pruning ${prunedCount} unnecessary nodes.`
      : `Minimax complete! Root (MAX) secures an optimal score of ${optimalScore} via ${pathNodes.map((id) => graph.nodeMap[id].shortLabel).join(' → ')} after checking all ${evaluatedCount} nodes.`,
    activeLine: useAlphaBeta ? 15 : 7,
    nodeStates: { ...states },
    nodeMetrics: cloneMetrics(metrics),
    activeEdgeIds: [],
    pathEdgeIds: pathEdges,
    prunedEdgeIds: Array.from(prunedEdges),
    telemetry: {
      visitedCount: evaluatedCount,
      frontierCount: 0,
      pathCost: `Score ${optimalScore}`,
      secondaryLabel: 'Pruned Nodes',
      secondaryValue: String(prunedCount),
    },
  };
}

export function computeMinimaxSteps(
  algorithm: MinimaxAlgorithm,
  graph: MinimaxGraph
): AlgorithmStep[] {
  return Array.from(runMinimaxGenerator(graph, algorithm === 'minimax-ab'));
}
