import { Link } from 'react-router-dom';
import { cn } from '../../utils';

export function BrandLogo({
  to = '/',
  tone = 'dark',
}: {
  to?: string;
  tone?: 'dark' | 'light';
}) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2.5 rounded-[8px] focus-visible:outline-offset-4"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-primary text-white shadow-xs">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M5 5V19M5 12H13M13 5V19"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18.5" cy="8.5" r="2.5" fill="currentColor" />
          <path
            d="M16.5 19L19 14.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="flex items-baseline gap-1">
        <span
          className={cn(
            'text-lg font-bold tracking-tight',
            tone === 'dark' ? 'text-text' : 'text-white',
          )}
        >
          HireSense
        </span>
        <span
          className={cn(
            'text-xs font-semibold tracking-wide uppercase',
            tone === 'dark' ? 'text-primary' : 'text-indigo-300',
          )}
        >
          AI
        </span>
      </span>
    </Link>
  );
}
