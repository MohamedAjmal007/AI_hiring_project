import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AdvisoryBanner,
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardHeader,
  CardSkeleton,
  ErrorState,
  Input,
  SalaryRange,
  Select,
  Textarea,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { applicationSchema, type ApplicationFormValues } from '../../schemas';
import { applicationService, candidateService, jobService } from '../../services';
import type { CandidateProfile, Job, ResumeDocument } from '../../types';
import { WORK_MODE_LABEL } from '../../utils';

export function ApplyJobPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();

  const [job, setJob] = useState<Job | null>(null);
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [resumes, setResumes] = useState<ResumeDocument[]>([]);
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: { resumeId: '', coverNote: '', portfolioUrl: '' },
  });

  useEffect(() => {
    if (!id || !user) return;
    setIsLoading(true);
    setLoadError(null);

    Promise.all([
      jobService.getJobById(id),
      candidateService.getProfile(user.id),
      candidateService.listResumes(user.id),
      applicationService.hasApplied(user.id, id),
    ])
      .then(([jobData, prof, resList, applied]) => {
        setJob(jobData);
        setProfile(prof);
        setResumes(resList);
        setAlreadyApplied(applied);
        const primary = resList.find((r) => r.isPrimary) ?? resList[0];
        if (primary) setValue('resumeId', primary.id);
        if (prof.portfolioUrl) setValue('portfolioUrl', prof.portfolioUrl);
      })
      .catch((err) => {
        setLoadError(
          err && typeof err === 'object' && 'message' in err
            ? String(err.message)
            : 'Unable to open application form.',
        );
      })
      .finally(() => setIsLoading(false));
  }, [id, user, setValue]);

  const onSubmit = async (values: ApplicationFormValues) => {
    if (!user || !job) return;
    try {
      const selectedResume = resumes.find((r) => r.id === values.resumeId);
      const created = await applicationService.submitApplication(user, {
        jobId: job.id,
        resumeId: values.resumeId,
        resumeFileName: selectedResume?.fileName,
        coverNote: values.coverNote,
        portfolioUrl: values.portfolioUrl,
      });
      success('Application submitted', `Your application for ${job.title} has been received.`);
      navigate(`/candidate/applications/${created.id}`, { replace: true });
    } catch (err) {
      toastError(
        'Submission failed',
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Could not submit application.',
      );
    }
  };

  if (isLoading) {
    return <CardSkeleton rows={7} />;
  }

  if (loadError || !job) {
    return <ErrorState message={loadError ?? 'Job not found.'} />;
  }

  if (alreadyApplied) {
    return (
      <div className="space-y-4">
        <Breadcrumbs
          items={[
            { label: 'Jobs', to: '/jobs' },
            { label: job.title, to: `/jobs/${job.id}` },
            { label: 'Apply' },
          ]}
        />
        <Card className="p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success-soft text-success">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-text">You already applied for this role</h1>
          <p className="mt-2 text-sm text-text-muted">
            Track your status, interviews, and recruiter updates from My Applications.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/candidate/applications">
              <Button variant="primary">View My Applications</Button>
            </Link>
            <Link to="/jobs">
              <Button variant="outline">Browse more jobs</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Jobs', to: '/jobs' },
          { label: job.title, to: `/jobs/${job.id}` },
          { label: 'Apply' },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader
              title={`Apply for ${job.title}`}
              description={`${job.company} · ${job.location} · ${WORK_MODE_LABEL[job.workMode]}`}
            />

            {resumes.length === 0 ? (
              <div className="mt-6 rounded-[10px] border border-warning-border bg-warning-soft p-5">
                <p className="text-sm font-semibold text-text">Upload a resume before applying</p>
                <p className="mt-1 text-sm text-text-muted">
                  You need at least one saved PDF or DOCX resume to attach to this application.
                </p>
                <Link to="/candidate/resume" className="mt-4 inline-block">
                  <Button size="sm" variant="primary">
                    Go to Resume Upload
                  </Button>
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5" noValidate>
                <div className="rounded-[10px] border border-border bg-bg-page p-4 text-sm">
                  <p className="font-semibold text-text">{profile?.name ?? user?.name}</p>
                  <p className="text-text-muted">
                    {profile?.email ?? user?.email}
                    {profile?.location ? ` · ${profile.location}` : ''}
                  </p>
                  <Link
                    to="/candidate/profile"
                    className="mt-2 inline-block text-xs font-semibold text-primary hover:text-primary-hover"
                  >
                    Edit profile details
                  </Link>
                </div>

                <Select
                  label="Select resume"
                  required
                  error={errors.resumeId?.message}
                  {...register('resumeId')}
                >
                  <option value="">Choose a resume...</option>
                  {resumes.map((resume) => (
                    <option key={resume.id} value={resume.id}>
                      {resume.fileName} {resume.isPrimary ? '(Primary)' : ''}
                    </option>
                  ))}
                </Select>

                <Input
                  label="Portfolio or LinkedIn link (optional)"
                  type="url"
                  placeholder="https://yourportfolio.dev"
                  error={errors.portfolioUrl?.message}
                  {...register('portfolioUrl')}
                />

                <Textarea
                  label="Cover note"
                  rows={5}
                  required
                  placeholder="Share why this role excites you and highlight one or two relevant projects..."
                  hint="Minimum 30 characters. Concise, specific notes help recruiters review quickly."
                  error={errors.coverNote?.message}
                  {...register('coverNote')}
                />

                <AdvisoryBanner compact />

                <div className="flex flex-wrap justify-end gap-3 pt-2">
                  <Link to={`/jobs/${job.id}`}>
                    <Button variant="outline">Cancel</Button>
                  </Link>
                  <Button
                    type="submit"
                    size="lg"
                    leftIcon={<Send className="h-4 w-4" />}
                    isLoading={isSubmitting}
                  >
                    Submit application
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </div>

        <div className="lg:col-span-4">
          <Card className="lg:sticky lg:top-24">
            <p className="text-xs font-semibold tracking-wide text-text-subtle uppercase">
              Role Summary
            </p>
            <h2 className="mt-2 text-lg font-semibold text-text">{job.title}</h2>
            <p className="text-sm text-text-muted">{job.company}</p>
            <div className="mt-3">
              <SalaryRange min={job.salaryMin} max={job.salaryMax} currency={job.currency} />
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold text-text-subtle uppercase">Core Skills</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {job.skills.map((skill) => (
                  <Badge key={skill} variant="primary" size="xs">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
