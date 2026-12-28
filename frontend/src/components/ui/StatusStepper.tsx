import { Check, X } from 'lucide-react';
import type { PipelineStage } from '../../types';
import { cn } from '../../utils';

const TRACK_STAGES: PipelineStage[] = ['Applied', 'Screening', 'Interview', 'Offer'];

export function StatusStepper({ stage }: { stage: PipelineStage }) {
  const isRejected = stage === 'Rejected';
  const currentIndex = isRejected ? -1 : TRACK_STAGES.indexOf(stage);

  return (
    <ol className="flex w-full items-center justify-between" aria-label="Application progress">
      {TRACK_STAGES.map((step, index) => {
        const isCompleted = !isRejected && index < currentIndex;
        const isCurrent = !isRejected && index === currentIndex;
        const isLast = index === TRACK_STAGES.length - 1;

        return (
          <li
            key={step}
            className={cn('flex items-center', !isLast && 'min-w-0 flex-1')}
          >
            <div className="flex shrink-0 flex-col items-center gap-1.5">
              <div
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors',
                  isCompleted && 'border-primary bg-primary text-white',
                  isCurrent && 'border-primary bg-primary-soft text-primary',
                  !isCompleted && !isCurrent && !isRejected && 'border-border-strong bg-surface text-text-subtle',
                  isRejected && index === 0 && 'border-danger bg-danger-soft text-danger',
                  isRejected && index > 0 && 'border-border bg-bg-page text-text-subtle',
                )}
              >
                {isCompleted ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : isRejected && index === 0 ? (
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </div>
              <span
                className={cn(
                  'text-[11px] font-medium whitespace-nowrap',
                  isCurrent ? 'text-primary' : isCompleted ? 'text-text' : 'text-text-subtle',
                )}
              >
                {step}
              </span>
            </div>
            {!isLast && (
              <div
                aria-hidden="true"
                className={cn(
                  'mx-1.5 mb-5 h-0.5 min-w-3 flex-1 rounded-full sm:mx-2',
                  isCompleted ? 'bg-primary' : 'bg-border',
                )}
              />
            )}
          </li>
        );
      })}
      {isRejected && (
        <li className="ml-3 flex flex-col items-center gap-1.5">
          <span className="inline-flex h-7 items-center rounded-full border border-danger-border bg-danger-soft px-2.5 text-xs font-semibold text-danger">
            Rejected
          </span>
          <span className="text-[11px] font-medium text-danger">Closed</span>
        </li>
      )}
    </ol>
  );
}
