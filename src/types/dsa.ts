export type VisualizerMode =
  | 'lattice'
  | 'bst'
  | 'minimax'
  | 'heap'
  | 'singly-ll'
  | 'doubly-ll'
  | 'stack'
  | 'queue'
  | 'binary-search'
  | 'linear-search'
  | 'find-min'
  | 'find-max';

export type LatticeAlgorithm = 'astar' | 'bfs' | 'dfs';
export type BstAlgorithm = 'bst-search' | 'bst-inorder';
export type MinimaxAlgorithm = 'minimax-ab' | 'minimax-plain';
export type HeapAlgorithm = 'min-heap' | 'max-heap';
export type SinglyLLAlgorithm = 'sll-search' | 'sll-reverse' | 'sll-traverse';
export type DoublyLLAlgorithm = 'dll-bidir-search' | 'dll-walk';
export type StackAlgorithm = 'stack-ops' | 'stack-search';
export type QueueAlgorithm = 'queue-ops' | 'queue-search';
export type BinarySearchAlgorithm = 'binary-search-run';
export type LinearSearchAlgorithm = 'linear-search-run';
export type FindMinAlgorithm = 'find-min-run';
export type FindMaxAlgorithm = 'find-max-run';

export type AlgorithmId =
  | LatticeAlgorithm
  | BstAlgorithm
  | MinimaxAlgorithm
  | HeapAlgorithm
  | SinglyLLAlgorithm
  | DoublyLLAlgorithm
  | StackAlgorithm
  | QueueAlgorithm
  | BinarySearchAlgorithm
  | LinearSearchAlgorithm
  | FindMinAlgorithm
  | FindMaxAlgorithm;

export type EditTool = 'wall' | 'start' | 'goal';
export type LatticeSize = '4x4x4' | '5x5x3';

export type NodeVisualState =
  | 'unvisited'
  | 'frontier'
  | 'current'
  | 'visited'
  | 'path'
  | 'pruned';

export type NodeRole =
  | 'normal'
  | 'start'
  | 'goal'
  | 'obstacle'
  | 'max'
  | 'min'
  | 'leaf'
  | 'root'
  | 'head'
  | 'tail'
  | 'top'
  | 'front'
  | 'rear'
  | 'pillar';

export interface Node3D {
  id: string;
  label: string;
  shortLabel?: string;
  position: [number, number, number];
  role: NodeRole;
  gridCoord?: [number, number, number];
  value?: number;
  depth?: number;
  index?: number;
  barHeight?: number;
  parentId?: string | null;
  leftId?: string | null;
  rightId?: string | null;
  childrenIds?: string[];
  leafIndex?: number;
}

export interface Edge3D {
  id: string;
  from: string;
  to: string;
  fromPos: [number, number, number];
  toPos: [number, number, number];
  directed?: boolean;
  directionHint?: 'next' | 'prev';
}

export interface NodeMetrics {
  g?: number;
  h?: number;
  f?: number;
  score?: number;
  alpha?: number;
  beta?: number;
  visitOrder?: number;
  pointerTag?: string;
  heapIndex?: number;
}

export interface StepTelemetry {
  visitedCount: number;
  frontierCount: number;
  pathCost: string;
  secondaryLabel?: string;
  secondaryValue?: string;
}

export interface AlgorithmStep {
  stepIndex: number;
  narration: string;
  activeLine: number;
  nodeStates: Record<string, NodeVisualState>;
  nodeMetrics: Record<string, NodeMetrics>;
  activeEdgeIds: string[];
  pathEdgeIds: string[];
  prunedEdgeIds: string[];
  telemetry: StepTelemetry;
}

export interface AlgorithmMetadata {
  id: AlgorithmId;
  mode: VisualizerMode;
  name: string;
  shortName: string;
  timeComplexity: string;
  spaceComplexity: string;
  description: string;
  pseudocode: string[];
}

export interface TopicDefinition {
  id: VisualizerMode;
  label: string;
  shortLabel: string;
  category: 'Graphs & Trees' | 'Linear Structures' | 'Search & Extremes';
  tagline: string;
  defaultAlgorithm: AlgorithmId;
  algorithms: Array<{ id: AlgorithmId; label: string }>;
}
