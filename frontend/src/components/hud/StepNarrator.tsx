import { AlgorithmStep } from '../../types/dsa';

interface StepNarratorProps {
  glassClass: string;
  step: AlgorithmStep | null;
  currentStepIndex: number;
  totalSteps: number;
  algorithmName: string;
}

export function StepNarrator({
  glassClass,
  step,
  currentStepIndex,
  totalSteps,
  algorithmName,
}: StepNarratorProps) {
  return (
    <section
      className={`pointer-events-auto w-full max-w-[540px] rounded-2xl px-5 py-3.5 shadow-2xl ${glassClass}`}
      aria-live="polite"
      aria-label="Current step explanation"
    >
      <div className="flex items-center justify-between gap-4 text-xs text-slate-400">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-[#F2BEBE] whitespace-nowrap">
            What&apos;s Happening Now
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="truncate text-slate-300">{algorithmName}</span>
        </div>
        <span className="font-mono tabular-nums text-slate-400 whitespace-nowrap shrink-0">
          Step {totalSteps > 0 ? currentStepIndex + 1 : 0} / {totalSteps}
        </span>
      </div>

      <p className="mt-1.5 text-sm leading-relaxed text-slate-100">
        {step?.narration ?? 'Press Play or Step Forward to explore the 3D algorithm.'}
      </p>
    </section>
  );
}
