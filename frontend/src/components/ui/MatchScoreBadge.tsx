import { Sparkles } from 'lucide-react';
import { cn, getScoreTone } from '../../utils';

export function MatchScoreBadge({
  score,
  showLabel = false,
  size = 'sm',
}: {
  score: number;
  showLabel?: boolean;
  size?: 'sm' | 'md';
}) {
  const tone = getScoreTone(score);
  return (
    <span
      title={`Sample analysis (advisory): ${score}% (${tone.label}). Excludes name, gender, age, photo, religion, caste, and address. Human recruiters make every decision.`}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border font-semibold tabular-nums whitespace-nowrap',
        size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
        tone.variant === 'success' && 'border-success-border bg-success-soft text-success',
        tone.variant === 'warning' && 'border-warning-border bg-warning-soft text-warning',
        tone.variant === 'danger' && 'border-danger-border bg-danger-soft text-danger',
      )}
    >
      <Sparkles className={size === 'sm' ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'} aria-hidden="true" />
      <span>{score}%</span>
      {showLabel && <span className="font-medium opacity-90">sample</span>}
    </span>
  );
}
