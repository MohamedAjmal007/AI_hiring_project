import type { ReactNode } from 'react';
import { cn } from '../../utils';
import { Card } from './Card';

export function StatCard({
  label,
  value,
  hint,
  icon,
  trend,
  trendTone = 'neutral',
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: ReactNode;
  trend?: string;
  trendTone?: 'success' | 'warning' | 'danger' | 'neutral';
}) {
  return (
    <Card padding="md" className="flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-text-muted">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-text sm:text-3xl">{value}</p>
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-primary-soft text-primary">
          {icon}
        </div>
      </div>
      {(hint || trend) && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {trend && (
            <span
              className={cn(
                'font-semibold',
                trendTone === 'success' && 'text-success',
                trendTone === 'warning' && 'text-warning',
                trendTone === 'danger' && 'text-danger',
                trendTone === 'neutral' && 'text-text-muted',
              )}
            >
              {trend}
            </span>
          )}
          {hint && <span className="text-text-subtle">{hint}</span>}
        </div>
      )}
    </Card>
  );
}
