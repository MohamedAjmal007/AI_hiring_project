import {
  ArrowRight,
  Briefcase,
  Calendar,
  CheckCircle2,
  FileText,
  Upload,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  CardSkeleton,
  EmptyState,
  ErrorState,
  MatchScoreBadge,
  SalaryRange,
  StatCard,
  StatusStepper,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import {
  applicationService,
  candidateService,
  interviewService,
  jobService,
  type ApplicationWithJob,
} from '../../services';
import type { CandidateProfile, Interview, Job, ResumeDocument } from '../../types';
import {
  calculateProfileCompleteness,
  formatDateTime,
  STAGE_META,
  WORK_MODE_LABEL,
} from '../../utils';

export function CandidateDashboardPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<CandidateProfile | null>(null);
  const [resumes, setResumes] = useState<ResumeDocument[]>([]);
  const [applications, setApplications] = useState<ApplicationWithJob[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    if (!user) return;
    setIsLoading(true);
    setError(null);
    try {
      const [p, r, a, i, j] = await Promise.all([
        candidateService.getProfile(user.id),
        candidateService.listResumes(user.id),
        applicationService.listCandidateApplications(user.id),
        interviewService.listInterviews({ candidateId: user.id }),
        jobService.listJobs(),
      ]);
      setProfile(p);
      setResumes(r);
      setApplications(a);
      setInterviews(i);
      setJobs(j);
    } catch (err) {
      setError(
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Unable to load your dashboard.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <CardSkeleton rows={2} />
          <CardSkeleton rows={2} />
          <CardSkeleton rows={2} />
          <CardSkeleton rows={2} />
        </div>
        <CardSkeleton rows={5} />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => void loadData()} />;
  }

  const completeness = calculateProfileCompleteness(profile, resumes.length > 0);
  const upcomingInterviews = interviews.filter(
    (i) => i.status === 'scheduled' || i.status === 'confirmed' || i.status === 'reschedule_requested',
  );
  const activeApps = applications.filter((a) => a.stage !== 'Rejected');
  const appliedIds = new Set(applications.map((a) => a.jobId));
  const recommendedJobs = jobs.filter((j) => !appliedIds.has(j.id)).slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
            Welcome back, {user?.name.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Track your active applications, upcoming interviews, and recommended open roles.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/candidate/resume">
            <Button variant="outline" size="sm" leftIcon={<Upload className="h-4 w-4" />}>
              Upload Resume
            </Button>
          </Link>
          <Link to="/jobs">
            <Button variant="primary" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Browse Jobs
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Applications"
          value={activeApps.length}
          icon={<FileText className="h-5 w-5" />}
          hint={`${applications.length} total submitted`}
        />
        <StatCard
          label="Upcoming Interviews"
          value={upcomingInterviews.length}
          icon={<Calendar className="h-5 w-5" />}
          hint={upcomingInterviews[0] ? formatDateTime(upcomingInterviews[0].scheduledAt) : 'None scheduled'}
        />
        <StatCard
          label="Profile Completeness"
          value={`${completeness.percent}%`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          trend={completeness.percent === 100 ? 'Ready to stand out' : `${completeness.missing.length} item(s) left`}
          trendTone={completeness.percent === 100 ? 'success' : 'warning'}
        />
        <StatCard
          label="Open Roles Available"
          value={jobs.length}
          icon={<Briefcase className="h-5 w-5" />}
          hint="Curated hiring teams"
        />
      </div>

      {/* Completeness banner if incomplete */}
      {completeness.percent < 100 && (
        <Card className="border-warning-border bg-warning-soft/50 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-text">Finish setting up your profile</h2>
              <p className="mt-0.5 text-xs text-text-muted">
                Missing: {completeness.missing.join(', ')}.
              </p>
            </div>
            <Link to={resumes.length === 0 ? '/candidate/resume' : '/candidate/profile'}>
              <Button size="sm" variant="outline">
                Complete now
              </Button>
            </Link>
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent applications */}
        <div className="space-y-4 lg:col-span-7">
          <Card>
            <CardHeader
              title="My Applications"
              description="Live hiring stage updates across your submissions."
              action={
                <Link to="/candidate/applications" className="text-sm font-semibold text-primary hover:text-primary-hover">
                  View all
                </Link>
              }
            />

            <div className="mt-5 space-y-4">
              {applications.length === 0 ? (
                <EmptyState
                  title="No applications yet"
                  description="Browse open roles to submit your first application and track progress here."
                  action={
                    <Link to="/jobs">
                      <Button size="sm">Browse Jobs</Button>
                    </Link>
                  }
                />
              ) : (
                applications.slice(0, 3).map((app) => {
                  const stageMeta = STAGE_META[app.stage];
                  return (
                    <div
                      key={app.id}
                      className="rounded-[10px] border border-border bg-bg-page p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <Link
                            to={`/candidate/applications/${app.id}`}
                            className="text-base font-semibold text-text hover:text-primary"
                          >
                            {app.job?.title ?? 'Role'}
                          </Link>
                          <p className="text-xs text-text-muted">{app.job?.company ?? 'Company'}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <MatchScoreBadge score={app.aiMatch.overallScore} />
                          <Badge variant={stageMeta.badgeVariant}>{stageMeta.label}</Badge>
                        </div>
                      </div>
                      <div className="mt-4">
                        <StatusStepper stage={app.stage} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>

        {/* Upcoming interviews & recommendations */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader
              title="Upcoming Interviews"
              action={
                <Link to="/candidate/interviews" className="text-sm font-semibold text-primary hover:text-primary-hover">
                  Schedule
                </Link>
              }
            />
            <div className="mt-4 space-y-3">
              {upcomingInterviews.length === 0 ? (
                <p className="rounded-[8px] bg-bg-page px-4 py-6 text-center text-sm text-text-muted">
                  No upcoming interviews scheduled yet.
                </p>
              ) : (
                upcomingInterviews.slice(0, 2).map((interview) => (
                  <div
                    key={interview.id}
                    className="rounded-[10px] border border-border bg-bg-page p-4"
                  >
                    <p className="text-sm font-semibold text-text">{interview.roundName}</p>
                    <p className="text-xs text-text-muted">
                      {interview.jobTitle} · {interview.company}
                    </p>
                    <p className="mt-2 text-xs font-medium text-primary">
                      {formatDateTime(interview.scheduledAt)} ({interview.durationMinutes} min)
                    </p>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Recommended Roles"
              description="Open positions you have not applied to yet."
            />
            <div className="mt-4 space-y-3">
              {recommendedJobs.map((job) => (
                <Link
                  key={job.id}
                  to={`/jobs/${job.id}`}
                  className="block rounded-[10px] border border-border p-3.5 transition-colors hover:border-primary/50 hover:bg-bg-page"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-text">{job.title}</p>
                      <p className="text-xs text-text-muted">
                        {job.company} · {WORK_MODE_LABEL[job.workMode]}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2">
                    <SalaryRange
                      min={job.salaryMin}
                      max={job.salaryMax}
                      currency={job.currency}
                      size="xs"
                    />
                  </div>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
