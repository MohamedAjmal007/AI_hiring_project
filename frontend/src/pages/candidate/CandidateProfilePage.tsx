import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Button,
  Card,
  CardHeader,
  CardSkeleton,
  ErrorState,
  Input,
  Select,
  SkillTagInput,
  Textarea,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { candidateProfileSchema, type CandidateProfileFormValues } from '../../schemas';
import { candidateService } from '../../services';
import type { CandidateProfile } from '../../types';
import { formatInrCompact, getUsdToInrRate } from '../../utils';

export function CandidateProfilePage() {
  const { user, refreshUser } = useAuth();
  const { success, error: toastError } = useToast();
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<CandidateProfileFormValues>({
    resolver: zodResolver(candidateProfileSchema),
    defaultValues: {
      name: '',
      phone: '',
      location: '',
      headline: '',
      summary: '',
      yearsExperience: 0,
      preferredWorkMode: 'hybrid',
      expectedSalary: undefined,
      portfolioUrl: '',
      linkedinUrl: '',
      githubUrl: '',
      skills: [],
    },
  });

  useEffect(() => {
    if (!user) return;
    setIsLoading(true);
    setLoadError(null);
    candidateService
      .getProfile(user.id)
      .then((data) => {
        setProfile(data);
        reset({
          name: data.name,
          phone: data.phone,
          location: data.location,
          headline: data.headline,
          summary: data.summary,
          yearsExperience: data.yearsExperience,
          preferredWorkMode: data.preferredWorkMode,
          expectedSalary: data.expectedSalary,
          portfolioUrl: data.portfolioUrl ?? '',
          linkedinUrl: data.linkedinUrl ?? '',
          githubUrl: data.githubUrl ?? '',
          skills: data.skills,
        });
      })
      .catch((err) => {
        setLoadError(
          err && typeof err === 'object' && 'message' in err
            ? String(err.message)
            : 'Unable to load profile.',
        );
      })
      .finally(() => setIsLoading(false));
  }, [user, reset]);

  const onSubmit = async (values: CandidateProfileFormValues) => {
    if (!user) return;
    try {
      const updated = await candidateService.updateProfile(user.id, values);
      setProfile(updated);
      refreshUser({ name: updated.name, title: updated.headline });
      reset(values);
      success('Profile saved', 'Your latest profile details and skills are now active.');
    } catch (err) {
      toastError(
        'Could not save profile',
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Please try again.',
      );
    }
  };

  if (isLoading) {
    return <CardSkeleton rows={8} />;
  }

  if (loadError) {
    return <ErrorState message={loadError} />;
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <Card>
          <CardHeader
            title="Basic Information"
            description="Shown to recruiters when you apply to open positions."
          />
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              required
              error={errors.name?.message}
              {...register('name')}
            />
            <Input
              label="Email address"
              value={profile?.email ?? user?.email ?? ''}
              disabled
              hint="Account email cannot be changed in this demo."
            />
            <Input
              label="Phone number"
              placeholder="+1 (415) 555-0100"
              required
              error={errors.phone?.message}
              {...register('phone')}
            />
            <Input
              label="Location"
              placeholder="San Francisco, CA"
              required
              error={errors.location?.message}
              {...register('location')}
            />
            <div className="sm:col-span-2">
              <Input
                label="Professional headline"
                placeholder="e.g. Senior Frontend Engineer specializing in React & TypeScript"
                required
                error={errors.headline?.message}
                {...register('headline')}
              />
            </div>
            <div className="sm:col-span-2">
              <Textarea
                label="About / Summary"
                rows={4}
                placeholder="Share what you build, domains you enjoy, and key outcomes..."
                required
                error={errors.summary?.message}
                {...register('summary')}
              />
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Skills & Preferences"
            description="Used to surface advisory skill-overlap notes for roles you apply to."
          />
          <div className="mt-5 space-y-5">
            <Controller
              control={control}
              name="skills"
              render={({ field }) => (
                <SkillTagInput
                  label="Core skills"
                  value={field.value}
                  onChange={field.onChange}
                  required
                  hint="Press Enter or comma after each skill."
                  error={errors.skills?.message}
                />
              )}
            />

            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Years of experience"
                type="number"
                min={0}
                max={50}
                required
                error={errors.yearsExperience?.message}
                {...register('yearsExperience', { valueAsNumber: true })}
              />
              <Select
                label="Preferred work mode"
                required
                error={errors.preferredWorkMode?.message}
                {...register('preferredWorkMode')}
              >
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">On-site</option>
              </Select>
              <Input
                label="Target salary (USD)"
                type="number"
                min={0}
                placeholder="160000"
                hint={
                  typeof watch('expectedSalary') === 'number' && (watch('expectedSalary') ?? 0) > 0
                    ? `≈ ${formatInrCompact((watch('expectedSalary') ?? 0) * getUsdToInrRate())} (at 1 USD ≈ ₹${getUsdToInrRate()})`
                    : 'Optional — shown in both USD and INR.'
                }
                error={errors.expectedSalary?.message}
                {...register('expectedSalary', {
                  setValueAs: (v) => (v === '' || v === null || Number.isNaN(Number(v)) ? undefined : Number(v)),
                })}
              />
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Links & Portfolio"
            description="Optional public profiles to give recruiters extra context."
          />
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <Input
              label="Portfolio URL"
              type="url"
              placeholder="https://yoursite.dev"
              error={errors.portfolioUrl?.message}
              {...register('portfolioUrl')}
            />
            <Input
              label="LinkedIn URL"
              type="url"
              placeholder="https://linkedin.com/in/..."
              error={errors.linkedinUrl?.message}
              {...register('linkedinUrl')}
            />
            <Input
              label="GitHub URL"
              type="url"
              placeholder="https://github.com/..."
              error={errors.githubUrl?.message}
              {...register('githubUrl')}
            />
          </div>
        </Card>

        <div className="flex items-center justify-end gap-3">
          {isDirty && (
            <span className="text-xs font-medium text-warning">You have unsaved changes</span>
          )}
          <Button
            type="submit"
            size="lg"
            leftIcon={<Save className="h-4 w-4" />}
            isLoading={isSubmitting}
          >
            Save profile
          </Button>
        </div>
      </form>
    </div>
  );
}
