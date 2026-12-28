import { cn, getDualSalaryRange } from '../../utils';

export function SalaryRange({
  min,
  max,
  currency = 'USD',
  align = 'left',
  size = 'sm',
  className,
}: {
  min: number;
  max: number;
  currency?: string;
  align?: 'left' | 'right';
  size?: 'xs' | 'sm';
  className?: string;
}) {
  const { primary, secondary, secondaryExact, rateLabel } = getDualSalaryRange(min, max, currency);

  return (
    <div
      title={`${primary} · ${secondaryExact} (${rateLabel})`}
      className={cn(
        'flex flex-col leading-tight',
        align === 'right' && 'items-end text-right',
        className,
      )}
    >
      <span
        className={cn(
          'font-semibold whitespace-nowrap text-text tabular-nums',
          size === 'xs' ? 'text-xs' : 'text-sm',
        )}
      >
        {primary}
      </span>
      <span
        className={cn(
          'mt-0.5 font-medium whitespace-nowrap text-text-muted tabular-nums',
          size === 'xs' ? 'text-[11px]' : 'text-xs',
        )}
      >
        {secondary}
      </span>
    </div>
  );
}
