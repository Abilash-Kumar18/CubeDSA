import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlgorithmId,
  BstAlgorithm,
  DoublyLLAlgorithm,
  EditTool,
  HeapAlgorithm,
  LatticeAlgorithm,
  LatticeSize,
  MinimaxAlgorithm,
  Node3D,
  QueueAlgorithm,
  SinglyLLAlgorithm,
  StackAlgorithm,
  VisualizerMode,
} from '../types/dsa';
import { ALGORITHM_METADATA, TOPIC_BY_ID } from '../engine/metadata';
import {
  buildLatticeGraph,
  computeLatticeSteps,
  coordToId,
  getDefaultEndpoints,
  getDefaultObstacles,
  getLatticeDims,
} from '../engine/lattice';
import {
  buildBstGraph,
  computeBstSteps,
  DEFAULT_BST_VALUES,
} from '../engine/bst';
import {
  buildMinimaxGraph,
  computeMinimaxSteps,
  DEFAULT_MINIMAX_LEAVES,
} from '../engine/minimax';
import {
  buildHeapGraph,
  computeHeapSteps,
  DEFAULT_HEAP_VALUES,
} from '../engine/heap';
import {
  buildDoublyLinkedListGraph,
  buildQueueGraph,
  buildSinglyLinkedListGraph,
  buildStackGraph,
  computeDoublyLinkedListSteps,
  computeQueueSteps,
  computeSinglyLinkedListSteps,
  computeStackSteps,
  DEFAULT_DLL_VALUES,
  DEFAULT_QUEUE_VALUES,
  DEFAULT_SLL_VALUES,
  DEFAULT_STACK_VALUES,
} from '../engine/linearStructures';
import {
  buildArrayPillarGraph,
  computeBinarySearchSteps,
  computeFindExtremeSteps,
  computeLinearSearchSteps,
  DEFAULT_BINARY_SEARCH_VALUES,
  DEFAULT_EXTREMES_VALUES,
  DEFAULT_LINEAR_SEARCH_VALUES,
} from '../engine/arraySearch';
import { CubeCanvas } from '../components/scene/CubeCanvas';
import { isSoftwareWebGL } from '../components/scene/webglUtils';
import { TopLeftControls } from '../components/hud/TopLeftControls';
import { StepNarrator } from '../components/hud/StepNarrator';
import { ColorLegend } from '../components/hud/ColorLegend';
import { RightInspector } from '../components/hud/RightInspector';
import { PlaybackDock } from '../components/hud/PlaybackDock';

function generateUniqueRandoms(count: number, min = 5, max = 96, sorted = false): number[] {
  const pool = new Set<number>();
  while (pool.size < count) {
    pool.add(Math.floor(Math.random() * (max - min + 1)) + min);
  }
  const arr = Array.from(pool);
  return sorted ? arr.sort((a, b) => a - b) : arr;
}

export default function App() {
  const [mode, setMode] = useState<VisualizerMode>('lattice');
  const [algorithm, setAlgorithm] = useState<AlgorithmId>('astar');

  // Lattice state
  const [latticeSize, setLatticeSize] = useState<LatticeSize>('4x4x4');
  const [startId, setStartId] = useState<string>(() => getDefaultEndpoints('4x4x4').startId);
  const [goalId, setGoalId] = useState<string>(() => getDefaultEndpoints('4x4x4').goalId);
  const [obstacles, setObstacles] = useState<Set<string>>(() =>
    getDefaultObstacles('4x4x4')
  );
  const [editTool, setEditTool] = useState<EditTool>('wall');

  // Datasets for all other 3D DSA topics
  const [minimaxLeaves, setMinimaxLeaves] = useState<number[]>(DEFAULT_MINIMAX_LEAVES);
  const [heapValues, setHeapValues] = useState<number[]>(DEFAULT_HEAP_VALUES);
  const [sllValues, setSllValues] = useState<number[]>(DEFAULT_SLL_VALUES);
  const [dllValues, setDllValues] = useState<number[]>(DEFAULT_DLL_VALUES);
  const [stackValues, setStackValues] = useState<number[]>(DEFAULT_STACK_VALUES);
  const [queueValues, setQueueValues] = useState<number[]>(DEFAULT_QUEUE_VALUES);
  const [binarySearchValues, setBinarySearchValues] = useState<number[]>(
    DEFAULT_BINARY_SEARCH_VALUES
  );
  const [linearSearchValues, setLinearSearchValues] = useState<number[]>(
    DEFAULT_LINEAR_SEARCH_VALUES
  );
  const [extremesValues, setExtremesValues] = useState<number[]>(
    DEFAULT_EXTREMES_VALUES
  );

  // Per-mode search target values
  const [targetsByMode, setTargetsByMode] = useState<Record<string, number>>({
    bst: 44,
    'singly-ll': 73,
    'doubly-ll': 68,
    stack: 47,
    queue: 55,
    'binary-search': 63,
    'linear-search': 31,
  });

  // Playback & UI state
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1);
  const [inspectorCollapsed, setInspectorCollapsed] = useState<boolean>(false);
  const [resetCameraSignal, setResetCameraSignal] = useState<number>(0);

  const glassClass = useMemo(() => {
    return isSoftwareWebGL()
      ? 'bg-slate-900/90 border border-white/10'
      : 'bg-slate-900/75 backdrop-blur-md border border-white/10';
  }, []);

  // Build active 3D graph structures
  const latticeGraph = useMemo(
    () => buildLatticeGraph(latticeSize, obstacles, startId, goalId),
    [latticeSize, obstacles, startId, goalId]
  );
  const bstGraph = useMemo(() => buildBstGraph(DEFAULT_BST_VALUES), []);
  const minimaxGraph = useMemo(() => buildMinimaxGraph(minimaxLeaves), [minimaxLeaves]);
  const heapGraph = useMemo(() => buildHeapGraph(heapValues), [heapValues]);
  const sllGraph = useMemo(() => buildSinglyLinkedListGraph(sllValues), [sllValues]);
  const dllGraph = useMemo(() => buildDoublyLinkedListGraph(dllValues), [dllValues]);
  const stackGraph = useMemo(() => buildStackGraph(stackValues), [stackValues]);
  const queueGraph = useMemo(() => buildQueueGraph(queueValues), [queueValues]);
  const binarySearchGraph = useMemo(
    () => buildArrayPillarGraph('bs', binarySearchValues),
    [binarySearchValues]
  );
  const linearSearchGraph = useMemo(
    () => buildArrayPillarGraph('ls', linearSearchValues),
    [linearSearchValues]
  );
  const extremesGraph = useMemo(
    () => buildArrayPillarGraph('ex', extremesValues),
    [extremesValues]
  );

  const activeTarget = targetsByMode[mode] ?? 44;

  const currentValues = useMemo(() => {
    switch (mode) {
      case 'bst':
        return DEFAULT_BST_VALUES;
      case 'heap':
        return heapValues;
      case 'singly-ll':
        return sllValues;
      case 'doubly-ll':
        return dllValues;
      case 'stack':
        return stackValues;
      case 'queue':
        return queueValues;
      case 'binary-search':
        return binarySearchValues;
      case 'linear-search':
        return linearSearchValues;
      case 'find-min':
      case 'find-max':
        return extremesValues;
      default:
        return [];
    }
  }, [
    mode,
    heapValues,
    sllValues,
    dllValues,
    stackValues,
    queueValues,
    binarySearchValues,
    linearSearchValues,
    extremesValues,
  ]);

  // Pre-compute deterministic generator snapshots for instant forward & backward scrubbing
  const steps = useMemo(() => {
    switch (mode) {
      case 'lattice': {
        const algo = (
          ['astar', 'bfs', 'dfs'].includes(algorithm) ? algorithm : 'astar'
        ) as LatticeAlgorithm;
        return computeLatticeSteps(algo, latticeGraph, startId, goalId);
      }
      case 'bst': {
        const algo = (
          ['bst-search', 'bst-inorder'].includes(algorithm)
            ? algorithm
            : 'bst-search'
        ) as BstAlgorithm;
        return computeBstSteps(algo, bstGraph, activeTarget);
      }
      case 'minimax': {
        const algo = (
          ['minimax-ab', 'minimax-plain'].includes(algorithm)
            ? algorithm
            : 'minimax-ab'
        ) as MinimaxAlgorithm;
        return computeMinimaxSteps(algo, minimaxGraph);
      }
      case 'heap': {
        const algo = (
          ['min-heap', 'max-heap'].includes(algorithm) ? algorithm : 'min-heap'
        ) as HeapAlgorithm;
        return computeHeapSteps(algo, heapGraph);
      }
      case 'singly-ll': {
        const algo = (
          ['sll-search', 'sll-reverse', 'sll-traverse'].includes(algorithm)
            ? algorithm
            : 'sll-search'
        ) as SinglyLLAlgorithm;
        return computeSinglyLinkedListSteps(algo, sllGraph, activeTarget);
      }
      case 'doubly-ll': {
        const algo = (
          ['dll-bidir-search', 'dll-walk'].includes(algorithm)
            ? algorithm
            : 'dll-bidir-search'
        ) as DoublyLLAlgorithm;
        return computeDoublyLinkedListSteps(algo, dllGraph, activeTarget);
      }
      case 'stack': {
        const algo = (
          ['stack-ops', 'stack-search'].includes(algorithm)
            ? algorithm
            : 'stack-ops'
        ) as StackAlgorithm;
        return computeStackSteps(algo, stackGraph, activeTarget);
      }
      case 'queue': {
        const algo = (
          ['queue-ops', 'queue-search'].includes(algorithm)
            ? algorithm
            : 'queue-ops'
        ) as QueueAlgorithm;
        return computeQueueSteps(algo, queueGraph, activeTarget);
      }
      case 'binary-search':
        return computeBinarySearchSteps(binarySearchGraph, activeTarget);
      case 'linear-search':
        return computeLinearSearchSteps(linearSearchGraph, activeTarget);
      case 'find-min':
        return computeFindExtremeSteps(extremesGraph, 'min');
      case 'find-max':
        return computeFindExtremeSteps(extremesGraph, 'max');
    }
  }, [
    mode,
    algorithm,
    latticeGraph,
    startId,
    goalId,
    bstGraph,
    minimaxGraph,
    heapGraph,
    sllGraph,
    dllGraph,
    stackGraph,
    queueGraph,
    binarySearchGraph,
    linearSearchGraph,
    extremesGraph,
    activeTarget,
  ]);

  const safeStepIndex = Math.min(stepIndex, Math.max(0, steps.length - 1));
  const currentStep = steps[safeStepIndex] ?? null;

  const { activeNodes, activeEdges } = useMemo(() => {
    switch (mode) {
      case 'lattice':
        return { activeNodes: latticeGraph.nodes, activeEdges: latticeGraph.edges };
      case 'bst':
        return { activeNodes: bstGraph.nodes, activeEdges: bstGraph.edges };
      case 'minimax':
        return { activeNodes: minimaxGraph.nodes, activeEdges: minimaxGraph.edges };
      case 'heap':
        return { activeNodes: heapGraph.nodes, activeEdges: heapGraph.edges };
      case 'singly-ll':
        return { activeNodes: sllGraph.nodes, activeEdges: sllGraph.edges };
      case 'doubly-ll':
        return { activeNodes: dllGraph.nodes, activeEdges: dllGraph.edges };
      case 'stack':
        return { activeNodes: stackGraph.nodes, activeEdges: stackGraph.edges };
      case 'queue':
        return { activeNodes: queueGraph.nodes, activeEdges: queueGraph.edges };
      case 'binary-search':
        return {
          activeNodes: binarySearchGraph.nodes,
          activeEdges: binarySearchGraph.edges,
        };
      case 'linear-search':
        return {
          activeNodes: linearSearchGraph.nodes,
          activeEdges: linearSearchGraph.edges,
        };
      case 'find-min':
      case 'find-max':
        return {
          activeNodes: extremesGraph.nodes,
          activeEdges: extremesGraph.edges,
        };
    }
  }, [
    mode,
    latticeGraph,
    bstGraph,
    minimaxGraph,
    heapGraph,
    sllGraph,
    dllGraph,
    stackGraph,
    queueGraph,
    binarySearchGraph,
    linearSearchGraph,
    extremesGraph,
  ]);

  const currentMeta = ALGORITHM_METADATA[algorithm];

  // Auto-advance playback timer
  useEffect(() => {
    if (!isPlaying) return;
    if (safeStepIndex >= steps.length - 1) {
      setIsPlaying(false);
      return;
    }

    const baseDelay = mode === 'lattice' ? 460 : 760;
    const intervalMs = Math.max(120, Math.round(baseDelay / speed));

    const timer = window.setTimeout(() => {
      setStepIndex((prev) => {
        if (prev >= steps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, safeStepIndex, steps.length, speed, mode]);

  // Handlers
  const handleModeChange = useCallback((nextMode: VisualizerMode) => {
    setMode(nextMode);
    setAlgorithm(TOPIC_BY_ID[nextMode].defaultAlgorithm);
    setStepIndex(0);
    setIsPlaying(false);
  }, []);

  const handleAlgorithmChange = useCallback((nextAlgo: AlgorithmId) => {
    setAlgorithm(nextAlgo);
    setStepIndex(0);
    setIsPlaying(false);
  }, []);

  const handleLatticeSizeChange = useCallback((nextSize: LatticeSize) => {
    const endpoints = getDefaultEndpoints(nextSize);
    setLatticeSize(nextSize);
    setStartId(endpoints.startId);
    setGoalId(endpoints.goalId);
    setObstacles(getDefaultObstacles(nextSize));
    setStepIndex(0);
    setIsPlaying(false);
  }, []);

  const handleRandomizeObstacles = useCallback(() => {
    const [nx, ny, nz] = getLatticeDims(latticeSize);
    const next = new Set<string>();
    for (let x = 0; x < nx; x++) {
      for (let y = 0; y < ny; y++) {
        for (let z = 0; z < nz; z++) {
          const id = coordToId(x, y, z);
          if (id === startId || id === goalId) continue;
          if (Math.random() < 0.24) {
            next.add(id);
          }
        }
      }
    }
    setObstacles(next);
    setStepIndex(0);
    setIsPlaying(false);
  }, [latticeSize, startId, goalId]);

  const handleClearObstacles = useCallback(() => {
    setObstacles(new Set());
    setStepIndex(0);
    setIsPlaying(false);
  }, []);

  const handleTargetValueChange = useCallback(
    (target: number) => {
      setTargetsByMode((prev) => ({ ...prev, [mode]: target }));
      if (mode === 'bst') setAlgorithm('bst-search');
      else if (mode === 'singly-ll') setAlgorithm('sll-search');
      else if (mode === 'doubly-ll') setAlgorithm('dll-bidir-search');
      else if (mode === 'stack') setAlgorithm('stack-search');
      else if (mode === 'queue') setAlgorithm('queue-search');
      setStepIndex(0);
      setIsPlaying(false);
    },
    [mode]
  );

  const handleMinimaxPreset = useCallback(
    (preset: 'default' | 'reverse' | 'random') => {
      if (preset === 'default') {
        setMinimaxLeaves(DEFAULT_MINIMAX_LEAVES);
      } else if (preset === 'reverse') {
        setMinimaxLeaves([2, 5, 1, 4, 6, 3, 9, 14, 11, 8, 15, 7]);
      } else {
        setMinimaxLeaves(
          Array.from({ length: 12 }, () => Math.floor(Math.random() * 19) - 2)
        );
      }
      setStepIndex(0);
      setIsPlaying(false);
    },
    []
  );

  const handleRandomizeDataset = useCallback(() => {
    if (mode === 'heap') {
      setHeapValues(generateUniqueRandoms(9, 8, 95, false));
    } else if (mode === 'singly-ll') {
      const next = generateUniqueRandoms(7, 10, 96, false);
      setSllValues(next);
      setTargetsByMode((prev) => ({ ...prev, 'singly-ll': next[4] }));
    } else if (mode === 'doubly-ll') {
      const next = generateUniqueRandoms(6, 10, 96, false);
      setDllValues(next);
      setTargetsByMode((prev) => ({ ...prev, 'doubly-ll': next[4] }));
    } else if (mode === 'stack') {
      const next = generateUniqueRandoms(6, 10, 96, false);
      setStackValues(next);
      setTargetsByMode((prev) => ({ ...prev, stack: next[2] }));
    } else if (mode === 'queue') {
      const next = generateUniqueRandoms(6, 10, 96, false);
      setQueueValues(next);
      setTargetsByMode((prev) => ({ ...prev, queue: next[3] }));
    } else if (mode === 'binary-search') {
      const next = generateUniqueRandoms(11, 4, 98, true);
      setBinarySearchValues(next);
      setTargetsByMode((prev) => ({ ...prev, 'binary-search': next[7] }));
    } else if (mode === 'linear-search') {
      const next = generateUniqueRandoms(10, 6, 96, false);
      setLinearSearchValues(next);
      setTargetsByMode((prev) => ({ ...prev, 'linear-search': next[6] }));
    } else if (mode === 'find-min' || mode === 'find-max') {
      setExtremesValues(generateUniqueRandoms(10, 6, 98, false));
    }
    setStepIndex(0);
    setIsPlaying(false);
  }, [mode]);

  const handleResetDataset = useCallback(() => {
    if (mode === 'heap') setHeapValues(DEFAULT_HEAP_VALUES);
    else if (mode === 'singly-ll') {
      setSllValues(DEFAULT_SLL_VALUES);
      setTargetsByMode((prev) => ({ ...prev, 'singly-ll': 73 }));
    } else if (mode === 'doubly-ll') {
      setDllValues(DEFAULT_DLL_VALUES);
      setTargetsByMode((prev) => ({ ...prev, 'doubly-ll': 68 }));
    } else if (mode === 'stack') {
      setStackValues(DEFAULT_STACK_VALUES);
      setTargetsByMode((prev) => ({ ...prev, stack: 47 }));
    } else if (mode === 'queue') {
      setQueueValues(DEFAULT_QUEUE_VALUES);
      setTargetsByMode((prev) => ({ ...prev, queue: 55 }));
    } else if (mode === 'binary-search') {
      setBinarySearchValues(DEFAULT_BINARY_SEARCH_VALUES);
      setTargetsByMode((prev) => ({ ...prev, 'binary-search': 63 }));
    } else if (mode === 'linear-search') {
      setLinearSearchValues(DEFAULT_LINEAR_SEARCH_VALUES);
      setTargetsByMode((prev) => ({ ...prev, 'linear-search': 31 }));
    } else if (mode === 'find-min' || mode === 'find-max') {
      setExtremesValues(DEFAULT_EXTREMES_VALUES);
    }
    setStepIndex(0);
    setIsPlaying(false);
  }, [mode]);

  // Interactive 3D node click handler across all 12 topics
  const handleNodeClick = useCallback(
    (node: Node3D) => {
      if (mode === 'lattice') {
        if (editTool === 'wall') {
          if (node.id === startId || node.id === goalId) return;
          setObstacles((prev) => {
            const next = new Set(prev);
            if (next.has(node.id)) next.delete(node.id);
            else next.add(node.id);
            return next;
          });
        } else if (editTool === 'start') {
          if (node.id === goalId) return;
          setObstacles((prev) => {
            const next = new Set(prev);
            next.delete(node.id);
            return next;
          });
          setStartId(node.id);
        } else if (editTool === 'goal') {
          if (node.id === startId) return;
          setObstacles((prev) => {
            const next = new Set(prev);
            next.delete(node.id);
            return next;
          });
          setGoalId(node.id);
        }
        setStepIndex(0);
        setIsPlaying(false);
        return;
      }

      if (mode === 'minimax' && node.role === 'leaf' && node.leafIndex !== undefined) {
        const idx = node.leafIndex;
        setMinimaxLeaves((prev) => {
          const next = [...prev];
          const currentVal = next[idx] ?? 0;
          next[idx] = currentVal >= 14 ? 1 : currentVal + 3;
          return next;
        });
        setStepIndex(0);
        setIsPlaying(false);
        return;
      }

      if (mode === 'heap' && node.index !== undefined) {
        const idx = node.index;
        setHeapValues((prev) => {
          const next = [...prev];
          const currVal = next[idx] ?? 20;
          next[idx] = currVal >= 85 ? 7 : currVal + 14;
          return next;
        });
        setStepIndex(0);
        setIsPlaying(false);
        return;
      }

      if ((mode === 'find-min' || mode === 'find-max') && node.index !== undefined) {
        const idx = node.index;
        setExtremesValues((prev) => {
          const next = [...prev];
          const currVal = next[idx] ?? 20;
          next[idx] = currVal >= 85 ? 5 : currVal + 16;
          return next;
        });
        setStepIndex(0);
        setIsPlaying(false);
        return;
      }

      if (node.value !== undefined) {
        handleTargetValueChange(node.value);
      }
    },
    [mode, editTool, startId, goalId, handleTargetValueChange]
  );

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      if (!prev && safeStepIndex >= steps.length - 1) {
        setStepIndex(0);
        return true;
      }
      return !prev;
    });
  }, [safeStepIndex, steps.length]);

  const handleStepBack = useCallback(() => {
    setIsPlaying(false);
    setStepIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleStepForward = useCallback(() => {
    setIsPlaying(false);
    setStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
  }, [steps.length]);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    setStepIndex(0);
  }, []);

  const handleScrub = useCallback((idx: number) => {
    setIsPlaying(false);
    setStepIndex(idx);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleStepForward();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleStepBack();
      } else if (e.key === 'r' || e.key === 'R') {
        handleReset();
      } else if (e.key === 'c' || e.key === 'C') {
        setResetCameraSignal((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, handleStepForward, handleStepBack, handleReset]);

  const showTargetHighlight =
    mode === 'bst' ||
    mode === 'singly-ll' ||
    mode === 'doubly-ll' ||
    mode === 'stack' ||
    mode === 'queue' ||
    mode === 'binary-search' ||
    mode === 'linear-search';

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#07070F]">
      {/* Full-screen Interactive 3D Space Canvas */}
      <CubeCanvas
        mode={mode}
        nodes={activeNodes}
        edges={activeEdges}
        step={currentStep}
        editTool={editTool}
        targetValue={showTargetHighlight ? activeTarget : undefined}
        resetCameraSignal={resetCameraSignal}
        onNodeClick={handleNodeClick}
      />

      {/* Glassmorphism Floating HUD Overlay */}
      <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4">
        {/* Top Row: Left Topic Dropdown & Controls | Center Step Narrator | Right Inspector */}
        <div className="flex items-start justify-between gap-4">
          <div className="shrink-0">
            <TopLeftControls
              glassClass={glassClass}
              mode={mode}
              algorithm={algorithm}
              editTool={editTool}
              latticeSize={latticeSize}
              targetValue={activeTarget}
              currentValues={currentValues}
              onModeChange={handleModeChange}
              onAlgorithmChange={handleAlgorithmChange}
              onEditToolChange={setEditTool}
              onLatticeSizeChange={handleLatticeSizeChange}
              onRandomizeObstacles={handleRandomizeObstacles}
              onClearObstacles={handleClearObstacles}
              onTargetValueChange={handleTargetValueChange}
              onMinimaxPreset={handleMinimaxPreset}
              onRandomizeDataset={handleRandomizeDataset}
              onResetDataset={handleResetDataset}
              onResetCamera={() => setResetCameraSignal((n) => n + 1)}
            />
          </div>

          <div className="flex flex-1 justify-center px-2">
            <StepNarrator
              glassClass={glassClass}
              step={currentStep}
              currentStepIndex={safeStepIndex}
              totalSteps={steps.length}
              algorithmName={currentMeta.name}
            />
          </div>

          <div className="hidden lg:flex shrink-0 justify-end">
            <RightInspector
              glassClass={glassClass}
              metadata={currentMeta}
              step={currentStep}
              collapsed={inspectorCollapsed}
              onToggleCollapse={() => setInspectorCollapsed((c) => !c)}
            />
          </div>
        </div>

        {/* Bottom Row: Bottom-Left Color Legend | Bottom-Center Playback Dock | Orbit Hint */}
        <div className="flex items-end justify-between gap-4">
          <div className="hidden sm:block shrink-0">
            <ColorLegend glassClass={glassClass} mode={mode} />
          </div>

          <div className="flex flex-1 justify-center">
            <PlaybackDock
              glassClass={glassClass}
              isPlaying={isPlaying}
              currentStepIndex={safeStepIndex}
              totalSteps={steps.length}
              speed={speed}
              onTogglePlay={handleTogglePlay}
              onStepBack={handleStepBack}
              onStepForward={handleStepForward}
              onReset={handleReset}
              onScrub={handleScrub}
              onSpeedChange={setSpeed}
            />
          </div>

          <div className="hidden xl:flex w-[288px] shrink-0 justify-end">
            <div
              className={`pointer-events-auto rounded-xl px-3.5 py-2 text-[11px] text-slate-400 ${glassClass}`}
            >
              Drag to orbit · Scroll to zoom · Right-drag to pan
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
