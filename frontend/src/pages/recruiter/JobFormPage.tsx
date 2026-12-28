import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Breadcrumbs,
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
import { jobFormSchema, type JobFormValues } from '../../schemas';
import { jobService } from '../../services';
import { getDualSalaryRange, splitLines } from '../../utils';

export function JobFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(isEditing);
  const [loadError, setLoadError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<JobFormValues>({
    resolver: zodResolver(jobFormSchema),
    defaultValues: {
      title: '',
      company: user?.company ?? 'Northstar Systems',
      department: 'Engineering',
      location: '',
      workMode: 'remote',
      employmentType: 'full-time',
      experienceLevel: 'mid',
      salaryMin: 120000,
      salaryMax: 150000,
      currency: 'USD',
      summary: '',
      description: '',
      responsibilitiesText: '',
      requirementsText: '',
      niceToHaveText: '',
      skills: [],
      status: 'open',
      closingDate: '',
    },
  });

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    setLoadError(null);
    jobService
      .getJobById(id)
      .then((job) => {
        reset({
          title: job.title,
          company: job.company,
          department: job.department,
          location: job.location,
          workMode: job.workMode,
          employmentType: job.employmentType,
          experienceLevel: job.experienceLevel,
          salaryMin: job.salaryMin,
          salaryMax: job.salaryMax,
          currency: job.currency,
          summary: job.summary,
          description: job.description,
          responsibilitiesText: job.responsibilities.join('\n'),
          requirementsText: job.requirements.join('\n'),
          niceToHaveText: job.niceToHave.join('\n'),
          skills: job.skills,
          status: job.status,
          closingDate: job.closingDate ?? '',
        });
      })
      .catch((err) => {
        setLoadError(
          err && typeof err === 'object' && 'message' in err
            ? String(err.message)
            : 'Unable to load job posting for editing.',
        );
      })
      .finally(() => setIsLoading(false));
  }, [id, reset]);

  const onSubmit = async (values: JobFormValues) => {
    if (!user) return;
    const payload = {
      title: values.title,
      company: values.company,
      department: values.department,
      location: values.location,
      workMode: values.workMode,
      employmentType: values.employmentType,
      experienceLevel: values.experienceLevel,
      salaryMin: values.salaryMin,
      salaryMax: values.salaryMax,
      currency: values.currency,
      summary: values.summary,
      description: values.description,
      responsibilities: splitLines(values.responsibilitiesText),
      requirements: splitLines(values.requirementsText),
      niceToHave: splitLines(values.niceToHaveText),
      skills: values.skills,
      status: values.status,
      closingDate: values.closingDate || undefined,
    };

    try {
      if (isEditing && id) {
        await jobService.updateJob(id, payload);
        success('Job updated', `"${payload.title}" changes have been saved.`);
      } else {
        await jobService.createJob(payload, user.id);
        success('Job published', `"${payload.title}" is now live in your jobs list.`);
      }
      navigate('/recruiter/jobs');
    } catch (err) {
      toastError(
        'Save failed',
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Could not save job posting.',
      );
    }
  };

  if (isLoading) return <CardSkeleton rows={9} />;
  if (loadError) return <ErrorState message={loadError} />;

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Jobs', to: '/recruiter/jobs' },
          { label: isEditing ? 'Edit job' : 'Create job' },
        ]}
      />

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
          {isEditing ? 'Edit Job Posting' : 'Create New Job Posting'}
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Define clear requirements, compensation, and skills so candidates can self-assess accurately.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <Card>
          <CardHeader title="Role Basics" />
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Input
                label="Job title"
                placeholder="e.g. Senior Frontend Engineer"
                required
                error={errors.title?.message}
                {...register('title')}
              />
            </div>
            <Input
              label="Company"
              required
              error={errors.company?.message}
              {...register('company')}
            />
            <Input
              label="Department"
              placeholder="e.g. Engineering, Design, Data & AI"
              required
              error={errors.department?.message}
              {...register('department')}
            />
            <Input
              label="Location"
              placeholder="e.g. San Francisco, CA or Remote (US)"
              required
              error={errors.location?.message}
              {...register('location')}
            />
            <Select
              label="Work mode"
              required
              error={errors.workMode?.message}
              {...register('workMode')}
            >
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">On-site</option>
            </Select>
            <Select
              label="Employment type"
              required
              error={errors.employmentType?.message}
              {...register('employmentType')}
            >
              <option value="full-time">Full-time</option>
              <option value="part-time">Part-time</option>
              <option value="contract">Contract</option>
              <option value="internship">Internship</option>
            </Select>
            <Select
              label="Experience level"
              required
              error={errors.experienceLevel?.message}
              {...register('experienceLevel')}
            >
              <option value="entry">Entry level</option>
              <option value="mid">Mid level</option>
              <option value="senior">Senior</option>
              <option value="lead">Lead / Staff</option>
            </Select>
          </div>
        </Card>

        <Card>
          <CardHeader title="Compensation & Status" />
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Select label="Currency" required error={errors.currency?.message} {...register('currency')}>
              <option value="USD">USD ($)</option>
              <option value="INR">INR (₹)</option>
            </Select>
            <Input
              label={`Salary min (${watch('currency') === 'INR' ? '₹' : '$'})`}
              type="number"
              required
              error={errors.salaryMin?.message}
              {...register('salaryMin', { valueAsNumber: true })}
            />
            <Input
              label={`Salary max (${watch('currency') === 'INR' ? '₹' : '$'})`}
              type="number"
              required
              error={errors.salaryMax?.message}
              {...register('salaryMax', { valueAsNumber: true })}
            />
            <Select label="Status" required error={errors.status?.message} {...register('status')}>
              <option value="open">Open</option>
              <option value="paused">Paused</option>
              <option value="closed">Closed</option>
            </Select>
            <Input
              label="Closing date"
              type="date"
              error={errors.closingDate?.message}
              {...register('closingDate')}
            />
          </div>
          {Number.isFinite(watch('salaryMin')) &&
            Number.isFinite(watch('salaryMax')) &&
            watch('salaryMin') > 0 &&
            watch('salaryMax') >= watch('salaryMin') && (() => {
              const preview = getDualSalaryRange(
                watch('salaryMin'),
                watch('salaryMax'),
                watch('currency'),
              );
              return (
                <p className="mt-3 text-xs text-text-muted">
                  Displayed on job cards as{' '}
                  <strong className="text-text">{preview.primary}</strong>{' '}
                  <span>({preview.secondary})</span> · {preview.rateLabel}
                </p>
              );
            })()}
        </Card>

        <Card>
          <CardHeader title="Description & Required Skills" />
          <div className="mt-5 space-y-4">
            <Input
              label="Short summary"
              placeholder="One or two calm sentences shown on the job listing card."
              required
              error={errors.summary?.message}
              {...register('summary')}
            />
            <Textarea
              label="Full role description"
              rows={4}
              required
              error={errors.description?.message}
              {...register('description')}
            />
            <Textarea
              label="Responsibilities (one per line)"
              rows={4}
              required
              placeholder={'Lead frontend architecture decisions\nPartner with design on accessibility'}
              error={errors.responsibilitiesText?.message}
              {...register('responsibilitiesText')}
            />
            <Textarea
              label="Requirements (one per line)"
              rows={4}
              required
              placeholder={'4+ years with React and TypeScript\nExperience building accessible web apps'}
              error={errors.requirementsText?.message}
              {...register('requirementsText')}
            />
            <Textarea
              label="Nice to have (optional, one per line)"
              rows={3}
              error={errors.niceToHaveText?.message}
              {...register('niceToHaveText')}
            />

            <Controller
              control={control}
              name="skills"
              render={({ field }) => (
                <SkillTagInput
                  label="Required skills"
                  value={field.value}
                  onChange={field.onChange}
                  required
                  hint="Add at least 2 skills. Used for advisory match transparency."
                  error={errors.skills?.message}
                />
              )}
            />
          </div>
        </Card>

        <div className="flex flex-wrap justify-end gap-3">
          <Link to="/recruiter/jobs">
            <Button variant="outline">Cancel</Button>
          </Link>
          <Button
            type="submit"
            size="lg"
            leftIcon={<Save className="h-4 w-4" />}
            isLoading={isSubmitting}
          >
            {isEditing ? 'Save changes' : 'Publish job'}
          </Button>
        </div>
      </form>
    </div>
  );
}
