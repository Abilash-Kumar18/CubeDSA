import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';

interface PlaybackDockProps {
  glassClass: string;
  isPlaying: boolean;
  currentStepIndex: number;
  totalSteps: number;
  speed: number;
  onTogglePlay: () => void;
  onStepBack: () => void;
  onStepForward: () => void;
  onReset: () => void;
  onScrub: (index: number) => void;
  onSpeedChange: (speed: number) => void;
}

const SPEED_OPTIONS = [0.5, 1, 2];

export function PlaybackDock({
  glassClass,
  isPlaying,
  currentStepIndex,
  totalSteps,
  speed,
  onTogglePlay,
  onStepBack,
  onStepForward,
  onReset,
  onScrub,
  onSpeedChange,
}: PlaybackDockProps) {
  const maxIndex = Math.max(0, totalSteps - 1);
  const atStart = currentStepIndex <= 0;
  const atEnd = currentStepIndex >= maxIndex;

  return (
    <div
      className={`pointer-events-auto flex w-full max-w-[660px] flex-wrap items-center gap-3 rounded-2xl px-4 py-2.5 shadow-2xl ${glassClass}`}
      role="region"
      aria-label="Algorithm playback controls"
    >
      {/* Transport Buttons */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onReset}
          title="Reset to Step 1 (R)"
          aria-label="Reset algorithm"
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A16EE8]"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onStepBack}
          disabled={atStart}
          title="Step Backward (Left Arrow)"
          aria-label="Step backward"
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A16EE8]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
          aria-label={isPlaying ? 'Pause playback' : 'Start playback'}
          className="flex h-9 items-center gap-1.5 rounded-xl bg-[#A16EE8] px-4 text-xs font-semibold text-slate-950 hover:bg-[#b589f2] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2BEBE]"
        >
          {isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5 fill-current" />
              Pause
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" />
              {atEnd ? 'Replay' : 'Play'}
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onStepForward}
          disabled={atEnd}
          title="Step Forward (Right Arrow)"
          aria-label="Step forward"
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A16EE8]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Timeline Scrubber Slider */}
      <div className="flex min-w-[140px] flex-1 items-center gap-3">
        <input
          type="range"
          min={0}
          max={maxIndex}
          value={Math.min(currentStepIndex, maxIndex)}
          onChange={(e) => onScrub(Number(e.target.value))}
          aria-label="Algorithm timeline scrubber"
          className="timeline-slider w-full"
        />
        <span className="font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap shrink-0">
          {totalSteps > 0 ? currentStepIndex + 1 : 0}/{totalSteps}
        </span>
      </div>

      {/* Speed Selector */}
      <div
        className="flex items-center rounded-xl bg-slate-950/60 p-1 border border-white/5 shrink-0"
        role="group"
        aria-label="Execution speed"
      >
        {SPEED_OPTIONS.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onSpeedChange(opt)}
            className={`rounded-lg px-2 py-1 font-mono text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              speed === opt
                ? 'bg-white/15 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {opt}x
          </button>
        ))}
      </div>
    </div>
  );
}
