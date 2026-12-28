import { Info } from 'lucide-react';
import { ADVISORY_AI_DISCLAIMER, cn } from '../../utils';

export function AdvisoryBanner({
  compact = false,
  label = 'Advisory AI · Sample analysis',
  text = ADVISORY_AI_DISCLAIMER,
  className,
}: {
  compact?: boolean;
  label?: string;
  text?: string;
  className?: string;
}) {
  return (
    <div
      role="note"
      className={cn(
        'flex items-start gap-2.5 rounded-[10px] border border-primary-border bg-primary-soft/70 text-text',
        compact ? 'px-3 py-2 text-xs' : 'px-4 py-3 text-sm',
        className,
      )}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <p className="leading-relaxed text-text-muted">
        <span className="font-semibold text-text">{label}: </span>
        {text}
      </p>
    </div>
  );
}
