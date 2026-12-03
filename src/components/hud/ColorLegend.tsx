import { LEGEND_ITEMS } from '../../engine/metadata';
import { VisualizerMode } from '../../types/dsa';

interface ColorLegendProps {
  glassClass: string;
  mode: VisualizerMode;
}

function getModeSubtitle(mode: VisualizerMode): string {
  switch (mode) {
    case 'lattice':
      return 'Start Green · Goal Amber';
    case 'bst':
      return 'Target Amber Ring';
    case 'minimax':
      return '▲ MAX · ▼ MIN · ◆ Leaf';
    case 'heap':
      return 'Root = Min / Max';
    case 'singly-ll':
      return 'Cyan = next → link';
    case 'doubly-ll':
      return 'Cyan next → · Rose ← prev';
    case 'stack':
      return 'LIFO · Top-most active';
    case 'queue':
      return 'FIFO · Front → Rear';
    case 'binary-search':
      return 'Sorted · Height = Value';
    case 'linear-search':
      return 'Height = Value';
    case 'find-min':
      return 'Red = Min Champion';
    case 'find-max':
      return 'Red = Max Champion';
  }
}

export function ColorLegend({ glassClass, mode }: ColorLegendProps) {
  return (
    <section
      className={`pointer-events-auto w-[288px] rounded-2xl px-4 py-3 shadow-2xl ${glassClass}`}
      aria-label="3D node color legend"
    >
      <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-white/10">
        <h2 className="text-xs font-semibold text-slate-200 whitespace-nowrap">
          Color Legend
        </h2>
        <span className="text-[11px] text-slate-400 truncate">
          {getModeSubtitle(mode)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-2">
        {LEGEND_ITEMS.map((item) => (
          <div key={item.state} className="flex items-start gap-2 min-w-0">
            <span
              className="mt-1 h-2.5 w-2.5 shrink-0 rounded-[3px] border border-white/15"
              style={{
                backgroundColor: item.swatch,
                opacity: item.dimmed ? 0.3 : 1,
                boxShadow: item.dimmed ? 'none' : `0 0 8px ${item.swatch}66`,
              }}
              aria-hidden="true"
            />
            <div className="min-w-0 leading-tight">
              <div className="text-xs font-medium text-slate-100 truncate">
                {item.label}
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {item.meaning}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
