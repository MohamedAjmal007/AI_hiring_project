import {
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  DollarSign,
  MapPin,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AdvisoryBanner,
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardSkeleton,
  ErrorState,
  SalaryRange,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { applicationService, jobService } from '../../services';
import type { Job } from '../../types';
import {
  EXPERIENCE_LABEL,
  formatDate,
  JOB_STATUS_META,
  WORK_MODE_LABEL,
} from '../../utils';

export function JobDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuth();
  const [job, setJob] = useState<Job | null>(null);
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setIsLoading(true);
    setError(null);

    Promise.all([
      jobService.getJobById(id),
      user?.role === 'candidate' ? applicationService.hasApplied(user.id, id) : Promise.resolve(false),
    ])
      .then(([jobData, applied]) => {
        if (!active) return;
        setJob(jobData);
        setAlreadyApplied(applied);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err && typeof err === 'object' && 'message' in err
            ? String(err.message)
            : 'Unable to load this job posting.',
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, user]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <CardSkeleton rows={6} />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'Jobs', to: '/jobs' }, { label: 'Unavailable' }]} />
        <ErrorState
          title="Job posting not found"
          message={error ?? 'This job opening may have been removed.'}
        />
        <div className="mt-6">
          <Link to="/jobs">
            <Button variant="outline">Back to all open roles</Button>
          </Link>
        </div>
      </div>
    );
  }

  const statusMeta = JOB_STATUS_META[job.status];

  const renderPrimaryAction = () => {
    if (job.status !== 'open') {
      return (
        <Button disabled className="w-full">
          Applications {statusMeta.label}
        </Button>
      );
    }

    if (user?.role === 'recruiter') {
      return (
        <div className="flex flex-col gap-2">
          <Link to={`/recruiter/jobs/${job.id}/applicants`}>
            <Button className="w-full" rightIcon={<ArrowRight className="h-4 w-4" />}>
              View Ranked Applicants
            </Button>
          </Link>
          <Link to={`/recruiter/jobs/${job.id}/edit`}>
            <Button variant="outline" className="w-full">
              Edit Job Posting
            </Button>
          </Link>
        </div>
      );
    }

    if (alreadyApplied) {
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-center gap-2 rounded-[8px] border border-success-border bg-success-soft px-4 py-2.5 text-sm font-semibold text-success">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Already Applied
          </div>
          <Link to="/candidate/applications" className="block">
            <Button variant="outline" className="w-full">
              Track Application
            </Button>
          </Link>
        </div>
      );
    }

    if (isAuthenticated && user?.role === 'candidate') {
      return (
        <Link to={`/candidate/jobs/${job.id}/apply`}>
          <Button size="lg" className="w-full" rightIcon={<ArrowRight className="h-4 w-4" />}>
            Apply for this role
          </Button>
        </Link>
      );
    }

    return (
      <div className="space-y-2.5">
        <Link to={`/login?next=/candidate/jobs/${job.id}/apply`} className="block">
          <Button size="lg" className="w-full" rightIcon={<ArrowRight className="h-4 w-4" />}>
            Sign in to apply
          </Button>
        </Link>
        <Link to="/register?role=candidate" className="block">
          <Button variant="outline" className="w-full">
            Create candidate account
          </Button>
        </Link>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Jobs', to: '/jobs' },
          { label: job.title },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Card className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
              <Badge variant="neutral">{job.department}</Badge>
              <Badge variant="primary">{WORK_MODE_LABEL[job.workMode]}</Badge>
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-text">{job.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-text-muted">
              <span className="inline-flex items-center gap-1.5 font-medium text-text">
                <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
                {job.company}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-text-subtle" aria-hidden="true" />
                {job.location}
              </span>
              <span className="inline-flex items-center gap-1.5 capitalize">
                <Briefcase className="h-4 w-4 text-text-subtle" aria-hidden="true" />
                {job.employmentType.replace('-', ' ')} · {EXPERIENCE_LABEL[job.experienceLevel]}
              </span>
            </div>

            <p className="mt-6 text-base leading-relaxed text-text-muted">{job.description}</p>

            <div className="mt-8">
              <h2 className="text-lg font-semibold text-text">Key Responsibilities</h2>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-text-muted">
                {job.responsibilities.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">
              <h2 className="text-lg font-semibold text-text">Requirements</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-text-muted">
                {job.requirements.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            {job.niceToHave.length > 0 && (
              <div className="mt-8">
                <h2 className="text-lg font-semibold text-text">Nice to Have</h2>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-text-muted">
                  {job.niceToHave.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          <AdvisoryBanner />
        </div>

        {/* Sticky sidebar card */}
        <div className="space-y-4 lg:col-span-4">
          <Card className="p-6 lg:sticky lg:top-24">
            <p className="text-xs font-semibold tracking-wide text-text-subtle uppercase">
              Role Overview
            </p>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex flex-col gap-1.5 border-b border-border pb-3">
                <span className="inline-flex items-center gap-1.5 text-text-muted">
                  <DollarSign className="h-4 w-4 text-text-subtle" aria-hidden="true" />
                  Compensation
                </span>
                <SalaryRange
                  min={job.salaryMin}
                  max={job.salaryMax}
                  currency={job.currency}
                />
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                <span className="inline-flex items-center gap-1.5 text-text-muted">
                  <Calendar className="h-4 w-4 text-text-subtle" aria-hidden="true" />
                  Posted
                </span>
                <span className="font-medium text-text">{formatDate(job.postedAt)}</span>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                <span className="inline-flex items-center gap-1.5 text-text-muted">
                  <Users className="h-4 w-4 text-text-subtle" aria-hidden="true" />
                  Applicants
                </span>
                <span className="font-medium text-text">{job.applicantCount}</span>
              </div>
            </div>

            <div className="mt-5">
              <p className="text-xs font-semibold tracking-wide text-text-subtle uppercase">
                Core Skills
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {job.skills.map((skill) => (
                  <Badge key={skill} variant="primary" size="xs">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="mt-6">{renderPrimaryAction()}</div>
          </Card>
        </div>
      </div>
    </div>
  );
}
