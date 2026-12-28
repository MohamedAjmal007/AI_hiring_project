import { zodResolver } from '@hookform/resolvers/zod';
import { Briefcase, Loader2, RefreshCw, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Card, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DEMO_ACCOUNTS } from '../../data/seedData';
import { loginSchema, type LoginFormValues } from '../../schemas';
import { pingHealthSilent, WAKE_WAITING_MESSAGE } from '../../services';

export function LoginPage() {
  const { login } = useAuth();
  const { success } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [formError, setFormError] = useState<string | null>(null);
  const [isWakeTimeout, setIsWakeTimeout] = useState(false);
  const [isWakingServer, setIsWakingServer] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const nextParam = searchParams.get('next');
  const fromState = (location.state as { from?: string } | null)?.from;

  const {
    register,
    handleSubmit,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    // Silently wake a sleeping backend as soon as the login page opens
    pingHealthSilent();
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const onSubmit = async (values: LoginFormValues) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setFormError(null);
    setIsWakeTimeout(false);
    try {
      const user = await login(values, {
        signal: controller.signal,
        onWaitingChange: (waiting) => setIsWakingServer(waiting),
      });
      success('Welcome back', `Signed in as ${user.name}.`);
      const target =
        nextParam ||
        fromState ||
        (user.role === 'recruiter' ? '/recruiter/dashboard' : '/candidate/dashboard');
      navigate(target, { replace: true });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const code =
        err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
      setIsWakeTimeout(code === 'SERVER_WAKE_TIMEOUT' || code === 'DATABASE_WAKING');
      setFormError(
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Unable to sign in. Please check your credentials.',
      );
    } finally {
      setIsWakingServer(false);
    }
  };

  const fillDemo = (role: 'candidate' | 'recruiter') => {
    const account = DEMO_ACCOUNTS[role];
    setValue('email', account.email, { shouldValidate: true, shouldDirty: true });
    setValue('password', account.password, { shouldValidate: true, shouldDirty: true });
    clearErrors();
    setFormError(null);
    setIsWakeTimeout(false);
  };

  const isBusy = isSubmitting || isWakingServer;

  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight text-text">Sign in to HireSense</h1>
        <p className="mt-2 text-sm text-text-muted">
          Access your candidate applications or recruiter hiring workspace.
        </p>
      </div>

      <Card className="mt-8 p-6 sm:p-8">
        {isWakingServer && (
          <div
            role="status"
            aria-live="polite"
            className="mb-5 flex items-center gap-3 rounded-[8px] border border-primary-border bg-primary-soft px-4 py-3 text-sm text-text"
          >
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" aria-hidden="true" />
            <span className="leading-snug">{WAKE_WAITING_MESSAGE}</span>
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="mb-5 space-y-3 rounded-[8px] border border-danger-border bg-danger-soft px-4 py-3 text-sm text-danger"
          >
            <p>{formError}</p>
            {isWakeTimeout && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                onClick={() => void handleSubmit(onSubmit)()}
                disabled={isBusy}
              >
                Try again
              </Button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            required
            error={errors.password?.message}
            {...register('password')}
          />

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={isBusy}
            isLoading={isBusy}
          >
            {isWakingServer ? 'Starting server...' : 'Sign in'}
          </Button>
        </form>

        <div className="mt-6 border-t border-border pt-5">
          <p className="text-xs font-semibold tracking-wide text-text-subtle uppercase">
            Quick Demo Accounts
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => fillDemo('candidate')}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-[8px] border border-border bg-bg-page px-3 py-2.5 text-xs font-semibold text-text transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
              Fill Candidate
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => fillDemo('recruiter')}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-[8px] border border-border bg-bg-page px-3 py-2.5 text-xs font-semibold text-text transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Fill Recruiter
            </button>
          </div>
          <p className="mt-3 text-center text-xs text-text-subtle">
            Password for both demo logins: <code className="font-mono text-text-muted">DemoPass123!</code>
          </p>
        </div>

        <p className="mt-6 text-center text-sm text-text-muted">
          New to HireSense AI?{' '}
          <Link to="/register" className="font-semibold text-primary hover:text-primary-hover">
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  );
}
