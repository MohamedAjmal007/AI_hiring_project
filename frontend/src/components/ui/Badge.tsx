import type { ReactNode } from 'react';
import { cn } from '../../utils';

export type BadgeVariant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

const styles: Record<BadgeVariant, string> = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  primary: 'bg-primary-soft text-primary border-primary-border',
  success: 'bg-success-soft text-success border-success-border',
  warning: 'bg-warning-soft text-warning border-warning-border',
  danger: 'bg-danger-soft text-danger border-danger-border',
};

export function Badge({
  children,
  variant = 'neutral',
  className,
  size = 'sm',
}: {
  children: ReactNode;
  variant?: BadgeVariant;
  size?: 'xs' | 'sm';
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap',
        size === 'xs' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs',
        styles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
