import { ChevronRight, Code2 } from 'lucide-react';
import { AlgorithmMetadata, AlgorithmStep } from '../../types/dsa';

interface RightInspectorProps {
  glassClass: string;
  metadata: AlgorithmMetadata;
  step: AlgorithmStep | null;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function RightInspector({
  glassClass,
  metadata,
  step,
  collapsed,
  onToggleCollapse,
}: RightInspectorProps) {
  if (collapsed) {
    return (
      <button
        type="button"
        onClick={onToggleCollapse}
        className={`pointer-events-auto inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:text-white transition-colors shadow-xl cursor-pointer ${glassClass}`}
      >
        <Code2 className="h-4 w-4 text-[#A16EE8]" />
        Inspector
      </button>
    );
  }

  const telemetry = step?.telemetry;

  return (
    <aside
      className={`pointer-events-auto flex max-h-[calc(100vh-148px)] w-[316px] flex-col rounded-2xl p-4 shadow-2xl ${glassClass}`}
      aria-label="Live telemetry and synced pseudocode"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-white truncate">
            {metadata.name}
          </h2>
          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
            <span>Time {metadata.timeComplexity}</span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span>Space {metadata.spaceComplexity}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          title="Collapse Inspector"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer shrink-0"
          aria-label="Collapse Inspector"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Live Telemetry Metrics */}
      <div className="grid grid-cols-3 gap-2 py-3 border-b border-white/10">
        <div>
          <div className="text-[11px] text-slate-400">Visited</div>
          <div className="mt-0.5 font-mono text-base font-semibold text-[#38BDF8] tabular-nums">
            {telemetry?.visitedCount ?? 0}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-400">Frontier</div>
          <div className="mt-0.5 font-mono text-base font-semibold text-[#A16EE8] tabular-nums">
            {telemetry?.frontierCount ?? 0}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-400">Outcome</div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-[#F2BEBE] tabular-nums truncate">
            {telemetry?.pathCost ?? '—'}
          </div>
        </div>
      </div>

      {/* Optional secondary readout (Pruned count / Sorted sequence) */}
      {telemetry?.secondaryLabel && (
        <div className="flex items-center justify-between gap-3 py-2.5 border-b border-white/10 text-xs">
          <span className="text-slate-400 shrink-0">
            {telemetry.secondaryLabel}
          </span>
          <span className="font-mono font-medium text-slate-100 tabular-nums truncate">
            {telemetry.secondaryValue}
          </span>
        </div>
      )}

      {/* Synced Pseudocode Viewer */}
      <div className="mt-3 flex min-h-0 flex-1 flex-col">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-medium text-slate-300">Synced Pseudocode</span>
          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
            Line {step?.activeLine ?? 1}
          </span>
        </div>

        <div className="hud-scroll flex-1 overflow-y-auto rounded-xl bg-slate-950/65 p-2.5 border border-white/5 font-mono text-[11.5px] leading-[1.65]">
          {metadata.pseudocode.map((line, idx) => {
            const lineNumber = idx + 1;
            const isActive = step?.activeLine === lineNumber;
            return (
              <div
                key={lineNumber}
                className={`flex items-start gap-2.5 rounded-md px-2 py-0.5 transition-colors duration-150 ${
                  isActive
                    ? 'bg-[#A16EE8]/25 text-white font-medium'
                    : 'text-slate-400'
                }`}
              >
                <span
                  className={`w-4 shrink-0 select-none text-right tabular-nums ${
                    isActive ? 'text-[#F2BEBE]' : 'text-slate-600'
                  }`}
                >
                  {lineNumber}
                </span>
                <span className="whitespace-pre break-words">{line}</span>
              </div>
            );
          })}
        </div>

        <p className="mt-2.5 text-[11.5px] leading-relaxed text-slate-400">
          {metadata.description}
        </p>
      </div>
    </aside>
  );
}
