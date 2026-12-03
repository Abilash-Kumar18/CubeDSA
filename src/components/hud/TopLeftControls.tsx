import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownWideNarrow,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpWideNarrow,
  Box,
  Camera,
  Check,
  ChevronDown,
  Eraser,
  Flag,
  GitBranch,
  Layers,
  ListOrdered,
  Network,
  PlayCircle,
  Search,
  Shuffle,
  SlidersHorizontal,
  Square,
  Triangle,
} from 'lucide-react';
import {
  AlgorithmId,
  EditTool,
  LatticeSize,
  TopicDefinition,
  VisualizerMode,
} from '../../types/dsa';
import { DSA_TOPICS, TOPIC_BY_ID } from '../../engine/metadata';

interface TopLeftControlsProps {
  glassClass: string;
  mode: VisualizerMode;
  algorithm: AlgorithmId;
  editTool: EditTool;
  latticeSize: LatticeSize;
  targetValue: number;
  currentValues: number[];
  onModeChange: (mode: VisualizerMode) => void;
  onAlgorithmChange: (algo: AlgorithmId) => void;
  onEditToolChange: (tool: EditTool) => void;
  onLatticeSizeChange: (size: LatticeSize) => void;
  onRandomizeObstacles: () => void;
  onClearObstacles: () => void;
  onTargetValueChange: (target: number) => void;
  onMinimaxPreset: (preset: 'default' | 'reverse' | 'random') => void;
  onRandomizeDataset: () => void;
  onResetDataset: () => void;
  onResetCamera: () => void;
}

const TOPIC_ICONS: Record<VisualizerMode, typeof Box> = {
  lattice: Box,
  bst: GitBranch,
  minimax: Network,
  heap: Triangle,
  'singly-ll': ArrowRight,
  'doubly-ll': ArrowLeftRight,
  stack: Layers,
  queue: ListOrdered,
  'binary-search': SlidersHorizontal,
  'linear-search': Search,
  'find-min': ArrowDownWideNarrow,
  'find-max': ArrowUpWideNarrow,
};

const CATEGORIES: Array<TopicDefinition['category']> = [
  'Graphs & Trees',
  'Linear Structures',
  'Search & Extremes',
];

export function TopLeftControls({
  glassClass,
  mode,
  algorithm,
  editTool,
  latticeSize,
  targetValue,
  currentValues,
  onModeChange,
  onAlgorithmChange,
  onEditToolChange,
  onLatticeSizeChange,
  onRandomizeObstacles,
  onClearObstacles,
  onTargetValueChange,
  onMinimaxPreset,
  onRandomizeDataset,
  onResetDataset,
  onResetCamera,
}: TopLeftControlsProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const activeTopic = TOPIC_BY_ID[mode];
  const ActiveIcon = TOPIC_ICONS[mode];
  const algos = activeTopic.algorithms;

  // Close dropdown on click outside or Escape
  useEffect(() => {
    if (!dropdownOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [dropdownOpen]);

  // Pick up to 4 representative values + 1 guaranteed Miss value for search presets
  const searchPresets = (() => {
    if (!currentValues.length) return [];
    const indices = [
      0,
      Math.floor(currentValues.length * 0.35),
      Math.floor(currentValues.length * 0.7),
      currentValues.length - 1,
    ];
    const uniqueVals = Array.from(
      new Set(indices.map((idx) => currentValues[idx]).filter((v) => v !== undefined))
    );
    let missVal = 40;
    while (currentValues.includes(missVal)) missVal += 3;
    return [
      ...uniqueVals.map((v) => ({ value: v, label: String(v) })),
      { value: missVal, label: `${missVal} (Miss)` },
    ];
  })();

  const supportsSearchTarget =
    mode === 'bst' ||
    mode === 'singly-ll' ||
    mode === 'doubly-ll' ||
    mode === 'stack' ||
    mode === 'queue' ||
    mode === 'binary-search' ||
    mode === 'linear-search';

  const isTargetActiveForAlgo =
    mode === 'bst'
      ? algorithm === 'bst-search'
      : mode === 'singly-ll'
      ? algorithm === 'sll-search'
      : mode === 'doubly-ll'
      ? algorithm === 'dll-bidir-search'
      : mode === 'stack'
      ? algorithm === 'stack-search'
      : mode === 'queue'
      ? algorithm === 'queue-search'
      : mode === 'binary-search' || mode === 'linear-search';

  return (
    <aside
      className={`pointer-events-auto relative w-[288px] rounded-2xl p-4 shadow-2xl ${glassClass}`}
      aria-label="Visualization topic and controls"
    >
      {/* Header Row: Wordmark + Reset Camera */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#A16EE8]/20 text-[#C4B5FD] border border-[#A16EE8]/30">
            <Box className="h-4 w-4" />
          </div>
          <h1 className="text-base font-bold tracking-tight text-white whitespace-nowrap">
            CubeDSA
          </h1>
        </div>

        <button
          type="button"
          onClick={onResetCamera}
          title="Reset Camera (C)"
          className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A16EE8]"
        >
          <Camera className="h-3.5 w-3.5" />
          Reset Cam
        </button>
      </div>

      {/* Categorized 3D Structure / DSA Topics Dropdown */}
      <div className="mt-3 relative" ref={dropdownRef}>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-medium text-slate-400">
            3D DSA Topic
          </span>
          <span className="text-[11px] text-slate-500">
            {DSA_TOPICS.length} topics
          </span>
        </div>

        <button
          type="button"
          onClick={() => setDropdownOpen((o) => !o)}
          aria-haspopup="listbox"
          aria-expanded={dropdownOpen}
          className="flex w-full items-center justify-between gap-2 rounded-xl bg-slate-950/75 px-3 py-2.5 text-left border border-white/12 hover:border-[#A16EE8]/60 hover:bg-slate-900/80 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A16EE8]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#A16EE8]/20 text-[#C4B5FD]">
              <ActiveIcon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {activeTopic.label}
              </div>
              <div className="text-[10.5px] text-slate-400 truncate">
                {activeTopic.category}
              </div>
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${
              dropdownOpen ? 'rotate-180 text-[#C4B5FD]' : ''
            }`}
          />
        </button>

        {/* Dropdown Popover Menu */}
        {dropdownOpen && (
          <div
            role="listbox"
            aria-label="Select a 3D Data Structure or Algorithm topic"
            className="hud-scroll absolute left-0 right-0 top-full z-50 mt-2 max-h-[66vh] overflow-y-auto rounded-2xl border border-white/15 bg-[#0B0F1F]/96 p-2 shadow-2xl backdrop-blur-xl"
          >
            {CATEGORIES.map((category, catIdx) => {
              const items = DSA_TOPICS.filter((t) => t.category === category);
              return (
                <div
                  key={category}
                  className={catIdx > 0 ? 'mt-2 pt-2 border-t border-white/8' : ''}
                >
                  <div className="px-2.5 py-1 text-[11px] font-semibold text-slate-400">
                    {category}
                  </div>
                  <div className="space-y-0.5">
                    {items.map((topic) => {
                      const Icon = TOPIC_ICONS[topic.id];
                      const selected = topic.id === mode;
                      return (
                        <button
                          key={topic.id}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            onModeChange(topic.id);
                            setDropdownOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#A16EE8]/22 text-white'
                              : 'text-slate-300 hover:bg-white/7 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={`h-4 w-4 shrink-0 ${
                                selected ? 'text-[#C4B5FD]' : 'text-slate-400'
                              }`}
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-medium truncate">
                                {topic.label}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {topic.tagline}
                              </div>
                            </div>
                          </div>
                          {selected && (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#F2BEBE]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Algorithm Selector (shown when a topic has multiple algorithms) */}
      {algos.length > 1 && (
        <div className="mt-3">
          <span className="block text-xs font-medium text-slate-400 mb-1.5">
            Algorithm
          </span>
          <div
            className={`grid gap-1 rounded-xl bg-slate-950/60 p-1 border border-white/5 ${
              algos.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
            }`}
          >
            {algos.map((item) => {
              const active = algorithm === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onAlgorithmChange(item.id)}
                  className={`rounded-lg px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A16EE8] ${
                    active
                      ? 'bg-white/15 text-white font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Contextual Interactive 3D Controls */}
      <div className="mt-3 pt-3 border-t border-white/10">
        {mode === 'lattice' && (
          <div className="space-y-2.5">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-slate-400">
                  3D Click Mode
                </span>
                <span className="text-[11px] text-slate-500">Click any cube</span>
              </div>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-950/60 p-1 border border-white/5">
                <button
                  type="button"
                  onClick={() => onEditToolChange('wall')}
                  className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    editTool === 'wall'
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Square className="h-3 w-3" />
                  Wall
                </button>
                <button
                  type="button"
                  onClick={() => onEditToolChange('start')}
                  className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    editTool === 'start'
                      ? 'bg-emerald-500/25 text-emerald-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <PlayCircle className="h-3 w-3" />
                  Start
                </button>
                <button
                  type="button"
                  onClick={() => onEditToolChange('goal')}
                  className={`flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    editTool === 'goal'
                      ? 'bg-amber-500/25 text-amber-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Flag className="h-3 w-3" />
                  Goal
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center rounded-lg bg-slate-950/60 p-0.5 border border-white/5">
                {(['4x4x4', '5x5x3'] as LatticeSize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onLatticeSizeChange(sz)}
                    className={`rounded-md px-2 py-1 text-[11px] font-mono font-medium transition-colors cursor-pointer ${
                      latticeSize === sz
                        ? 'bg-white/15 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onRandomizeObstacles}
                  title="Generate random 3D walls"
                  className="inline-flex items-center gap-1 rounded-lg bg-white/5 px-2 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Shuffle className="h-3 w-3" />
                  Walls
                </button>
                <button
                  type="button"
                  onClick={onClearObstacles}
                  title="Clear all obstacles"
                  className="inline-flex items-center gap-1 rounded-lg bg-white/5 px-2 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Eraser className="h-3 w-3" />
                  Clear
                </button>
              </div>
            </div>
          </div>
        )}

        {mode === 'minimax' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">
                Leaf Utility Scores
              </span>
              <span className="text-[11px] text-slate-500">▲ MAX · ▼ MIN</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => onMinimaxPreset('default')}
                className="rounded-lg bg-white/5 px-2 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Classic
              </button>
              <button
                type="button"
                onClick={() => onMinimaxPreset('reverse')}
                className="rounded-lg bg-white/5 px-2 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                High Right
              </button>
              <button
                type="button"
                onClick={() => onMinimaxPreset('random')}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-white/5 px-2 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="h-3 w-3" />
                Random
              </button>
            </div>
            <p className="text-[11px] leading-snug text-slate-400">
              Click any bottom leaf jewel in 3D to change its utility score.
            </p>
          </div>
        )}

        {supportsSearchTarget && (
          <div className="space-y-2">
            {isTargetActiveForAlgo && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">
                    Search Target
                  </span>
                  <span className="text-xs font-mono font-semibold text-amber-300 tabular-nums">
                    {targetValue}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {searchPresets.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => onTargetValueChange(preset.value)}
                      className={`rounded-lg px-2 py-1 text-[11px] font-mono font-medium transition-colors cursor-pointer ${
                        targetValue === preset.value
                          ? 'bg-amber-400/20 text-amber-200 border border-amber-400/35'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-transparent'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </>
            )}

            {mode !== 'bst' && (
              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={onResetDataset}
                  className="rounded-lg bg-white/5 px-2 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  Default Data
                </button>
                <button
                  type="button"
                  onClick={onRandomizeDataset}
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-white/5 px-2 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Shuffle className="h-3 w-3" />
                  Randomize
                </button>
              </div>
            )}

            <p className="text-[11px] leading-snug text-slate-400">
              Click any 3D node to search for its value immediately.
            </p>
          </div>
        )}

        {(mode === 'find-min' || mode === 'find-max' || mode === 'heap') && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">
                Dataset Values
              </span>
              <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                {currentValues.length} items
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onResetDataset}
                className="rounded-lg bg-white/5 px-2 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Default Data
              </button>
              <button
                type="button"
                onClick={onRandomizeDataset}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-white/5 px-2 py-1.5 text-[11px] font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="h-3 w-3" />
                Randomize
              </button>
            </div>
            <p className="text-[11px] leading-snug text-slate-400">
              {mode === 'heap'
                ? 'Click any heap node in 3D to change its value and re-heapify.'
                : 'Click any 3D pillar to adjust its value and test a new winner.'}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
