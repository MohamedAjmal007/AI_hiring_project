import {
  ArrowRight,
  Briefcase,
  Calendar,
  Clock,
  PlusCircle,
  Sparkles,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AdvisoryBanner,
  Badge,
  Button,
  Card,
  CardHeader,
  CardSkeleton,
  ErrorState,
  MatchScoreBadge,
  StatCard,
} from '../../components/ui';
import {
  analyticsService,
  applicationService,
  interviewService,
  type ApplicationWithJob,
} from '../../services';
import type { AnalyticsOverview, Interview } from '../../types';
import { formatDateTime, INTERVIEW_STATUS_META, STAGE_META } from '../../utils';

export function RecruiterDashboardPage() {
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [recentApplicants, setRecentApplicants] = useState<ApplicationWithJob[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [ov, apps, ints] = await Promise.all([
        analyticsService.getOverview(),
        applicationService.listAllApplications({ sort: 'score_desc' }),
        interviewService.listInterviews(),
      ]);
      setOverview(ov);
      setRecentApplicants(apps.slice(0, 5));
      setInterviews(ints.filter((i) => i.status !== 'completed' && i.status !== 'cancelled').slice(0, 3));
    } catch (err) {
      setError(
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Unable to load dashboard data.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <CardSkeleton rows={2} />
          <CardSkeleton rows={2} />
          <CardSkeleton rows={2} />
          <CardSkeleton rows={2} />
        </div>
        <CardSkeleton rows={6} />
      </div>
    );
  }

  if (error || !overview) {
    return <ErrorState message={error ?? 'Dashboard unavailable.'} onRetry={() => void load()} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
            Recruiter Dashboard
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Monitor open roles, pipeline health, and upcoming interviews at a glance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/recruiter/pipeline">
            <Button variant="outline" size="sm">
              Open Pipeline
            </Button>
          </Link>
          <Link to="/recruiter/jobs/new">
            <Button variant="primary" size="sm" leftIcon={<PlusCircle className="h-4 w-4" />}>
              Create Job
            </Button>
          </Link>
        </div>
      </div>

      <AdvisoryBanner compact />

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Open Roles"
          value={overview.totalOpenJobs}
          icon={<Briefcase className="h-5 w-5" />}
          hint="Accepting applications"
        />
        <StatCard
          label="Total Applicants"
          value={overview.totalApplicants}
          icon={<Users className="h-5 w-5" />}
          trend={`${overview.avgMatchScore}% avg advisory score`}
          trendTone="neutral"
        />
        <StatCard
          label="Interviews This Week"
          value={overview.interviewsThisWeek}
          icon={<Calendar className="h-5 w-5" />}
          hint="Scheduled & confirmed"
        />
        <StatCard
          label="Avg Time to Hire"
          value={`${overview.avgTimeToHireDays}d`}
          icon={<Clock className="h-5 w-5" />}
          trend={`${overview.offerAcceptanceRate}% offer acceptance`}
          trendTone="success"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Applications & Interviews"
            description="Weekly hiring activity across open roles."
            action={
              <Link
                to="/recruiter/analytics"
                className="text-sm font-semibold text-primary hover:text-primary-hover"
              >
                Full analytics
              </Link>
            }
          />
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overview.trend} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="period" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="applications" name="Applications" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="interviews" name="Interviews" fill="#94A3B8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Pipeline Funnel"
            description="Live candidate counts by stage."
            action={
              <Link
                to="/recruiter/pipeline"
                className="text-sm font-semibold text-primary hover:text-primary-hover"
              >
                Board
              </Link>
            }
          />
          <div className="mt-5 space-y-4">
            {overview.funnel.map((stage) => {
              const meta = STAGE_META[stage.stage];
              return (
                <div key={stage.stage}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-text">{meta.label}</span>
                    <span className="text-xs font-semibold text-text-muted tabular-nums">
                      {stage.count} ({stage.conversionRate}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 rounded-full bg-slate-100">
                    <div
                      className={`h-2.5 rounded-full transition-all ${
                        stage.stage === 'Offer'
                          ? 'bg-success'
                          : stage.stage === 'Rejected'
                            ? 'bg-danger'
                            : stage.stage === 'Screening'
                              ? 'bg-warning'
                              : stage.stage === 'Interview'
                                ? 'bg-primary'
                                : 'bg-slate-400'
                      }`}
                      style={{ width: `${Math.max(stage.count > 0 ? 8 : 0, stage.conversionRate)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Bottom tables */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Top Advisory Matches"
            description="Review candidates with strong skill overlap. Recruiters decide who advances."
            action={
              <Link
                to="/recruiter/applicants"
                className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary-hover"
              >
                All applicants
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />
          <div className="mt-4 divide-y divide-border">
            {recentApplicants.map((app) => (
              <div
                key={app.id}
                className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <Link
                    to={`/recruiter/candidates/${app.id}`}
                    className="text-sm font-semibold text-text hover:text-primary"
                  >
                    {app.candidateName}
                  </Link>
                  <p className="truncate text-xs text-text-muted">
                    {app.job?.title ?? 'Role'} · {app.candidateLocation}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <MatchScoreBadge score={app.aiMatch.overallScore} />
                  <Badge variant={STAGE_META[app.stage].badgeVariant} size="xs">
                    {app.stage}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Upcoming Interviews"
            action={
              <Link
                to="/recruiter/interviews"
                className="text-sm font-semibold text-primary hover:text-primary-hover"
              >
                Schedule
              </Link>
            }
          />
          <div className="mt-4 space-y-3">
            {interviews.length === 0 ? (
              <p className="rounded-[8px] bg-bg-page px-4 py-6 text-center text-sm text-text-muted">
                No upcoming interviews scheduled.
              </p>
            ) : (
              interviews.map((interview) => (
                <div key={interview.id} className="rounded-[10px] border border-border bg-bg-page p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-text">
                        {interview.candidateName}
                      </p>
                      <p className="truncate text-xs text-text-muted">{interview.roundName}</p>
                    </div>
                    <Badge variant={INTERVIEW_STATUS_META[interview.status].variant} size="xs">
                      {INTERVIEW_STATUS_META[interview.status].label}
                    </Badge>
                  </div>
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatDateTime(interview.scheduledAt)} · {interview.durationMinutes} min
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
