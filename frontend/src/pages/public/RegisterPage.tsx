import { zodResolver } from '@hookform/resolvers/zod';
import { Briefcase, Users } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Card, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { registerSchema, type RegisterFormValues } from '../../schemas';
import { cn } from '../../utils';

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'recruiter' ? 'recruiter' : 'candidate';
  const { register: registerAccount } = useAuth();
  const { success } = useToast();
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: initialRole,
      name: '',
      email: '',
      company: '',
      title: '',
      password: '',
      confirmPassword: '',
    },
  });

  const selectedRole = useWatch({ control, name: 'role', defaultValue: initialRole });

  const onSubmit = async (values: RegisterFormValues) => {
    setFormError(null);
    try {
      const user = await registerAccount({
        role: values.role,
        name: values.name,
        email: values.email,
        password: values.password,
        company: values.company,
        title: values.title,
      });
      success('Account created', `Welcome to HireSense AI, ${user.name}!`);
      navigate(
        user.role === 'recruiter' ? '/recruiter/dashboard' : '/candidate/dashboard',
        { replace: true },
      );
    } catch (err) {
      setFormError(
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Could not create your account. Please try again.',
      );
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-lg flex-col justify-center px-4 py-12 sm:px-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight text-text">Create your account</h1>
        <p className="mt-2 text-sm text-text-muted">
          Choose whether you are exploring roles or hiring for your team.
        </p>
      </div>

      <Card className="mt-8 p-6 sm:p-8">
        {formError && (
          <div
            role="alert"
            className="mb-5 rounded-[8px] border border-danger-border bg-danger-soft px-4 py-3 text-sm text-danger"
          >
            {formError}
          </div>
        )}

        <div className="mb-6 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account role">
          <button
            type="button"
            role="radio"
            aria-checked={selectedRole === 'candidate'}
            onClick={() => setValue('role', 'candidate', { shouldValidate: true, shouldDirty: true })}
            className={cn(
              'flex cursor-pointer flex-col items-start rounded-[10px] border p-3.5 text-left transition-colors',
              selectedRole === 'candidate'
                ? 'border-primary bg-primary-soft text-primary ring-1 ring-primary'
                : 'border-border bg-surface text-text-muted hover:bg-bg-page',
            )}
          >
            <Briefcase className="h-5 w-5" aria-hidden="true" />
            <span className="mt-2 text-sm font-semibold text-text">Candidate</span>
            <span className="text-xs text-text-muted">Apply & track jobs</span>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={selectedRole === 'recruiter'}
            onClick={() => setValue('role', 'recruiter', { shouldValidate: true, shouldDirty: true })}
            className={cn(
              'flex cursor-pointer flex-col items-start rounded-[10px] border p-3.5 text-left transition-colors',
              selectedRole === 'recruiter'
                ? 'border-primary bg-primary-soft text-primary ring-1 ring-primary'
                : 'border-border bg-surface text-text-muted hover:bg-bg-page',
            )}
          >
            <Users className="h-5 w-5" aria-hidden="true" />
            <span className="mt-2 text-sm font-semibold text-text">Recruiter</span>
            <span className="text-xs text-text-muted">Post jobs & hire</span>
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            label="Full name"
            placeholder="e.g. Jordan Lee"
            required
            error={errors.name?.message}
            {...register('name')}
          />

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
            label={selectedRole === 'recruiter' ? 'Your role / title' : 'Current headline or role'}
            placeholder={
              selectedRole === 'recruiter'
                ? 'e.g. Technical Recruiter'
                : 'e.g. Frontend Developer'
            }
            required
            error={errors.title?.message}
            {...register('title')}
          />

          {selectedRole === 'recruiter' && (
            <Input
              label="Company name"
              placeholder="e.g. Northstar Systems"
              required
              error={errors.company?.message}
              {...register('company')}
            />
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              required
              error={errors.password?.message}
              {...register('password')}
            />
            <Input
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter password"
              required
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />
          </div>

          <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
            Create {selectedRole === 'recruiter' ? 'recruiter' : 'candidate'} account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-text-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary hover:text-primary-hover">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
