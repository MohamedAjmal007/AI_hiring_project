import { Briefcase, Clock, Sparkles, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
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
  Card,
  CardHeader,
  CardSkeleton,
  ErrorState,
  StatCard,
} from '../../components/ui';
import { analyticsService } from '../../services';
import type { AnalyticsOverview } from '../../types';
import { JOB_STATUS_META } from '../../utils';

export function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const ov = await analyticsService.getOverview();
      setData(ov);
    } catch (err) {
      setError(
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Unable to load analytics.',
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

  if (error || !data) {
    return <ErrorState message={error ?? 'Analytics unavailable.'} onRetry={() => void load()} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
          Hiring Analytics
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Track hiring velocity, skill alignment distribution, and requisition performance.
        </p>
      </div>

      <AdvisoryBanner compact />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Open Roles"
          value={data.totalOpenJobs}
          icon={<Briefcase className="h-5 w-5" />}
        />
        <StatCard
          label="Avg Time to Hire"
          value={`${data.avgTimeToHireDays} days`}
          icon={<Clock className="h-5 w-5" />}
          trend="3 days faster vs Q3"
          trendTone="success"
        />
        <StatCard
          label="Offer Acceptance Rate"
          value={`${data.offerAcceptanceRate}%`}
          icon={<TrendingUp className="h-5 w-5" />}
          trend="Healthy benchmark"
          trendTone="success"
        />
        <StatCard
          label="Avg Advisory Match"
          value={`${data.avgMatchScore}%`}
          icon={<Sparkles className="h-5 w-5" />}
          hint="Across active applicants"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Application Velocity"
            description="Applications and interviews trend over the past 6 weeks."
          />
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trend} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="period" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid #E2E8F0',
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="applications"
                  name="Applications"
                  stroke="#4F46E5"
                  fill="#EEF2FF"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="interviews"
                  name="Interviews"
                  stroke="#15803D"
                  fill="#F0FDF4"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Advisory Score Distribution"
            description="Count of applicants grouped by skill-overlap score band."
          />
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.scoreDistribution} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="range" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid #E2E8F0',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" name="Applicants" fill="#4F46E5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Most Requested vs. Matched Skills"
          description="Compare how often a skill is required against verified matches in the talent pool."
        />
        <div className="mt-5 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.topSkills} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="skill" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: 10,
                  border: '1px solid #E2E8F0',
                  fontSize: 12,
                }}
              />
              <Bar dataKey="demandCount" name="Required in jobs" fill="#94A3B8" radius={[6, 6, 0, 0]} />
              <Bar dataKey="matchedCount" name="Matched in applicants" fill="#15803D" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card padding="none" className="overflow-hidden">
        <div className="border-b border-border px-6 py-4">
          <h2 className="text-lg font-semibold text-text">Requisition Performance</h2>
          <p className="text-sm text-text-muted">Live metrics per open and paused role.</p>
        </div>
        <div className="thin-scroll overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-bg-page text-xs font-semibold tracking-wide text-text-subtle uppercase">
                <th className="px-6 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Applicants</th>
                <th className="px-4 py-3">Shortlisted</th>
                <th className="px-4 py-3">Interviews</th>
                <th className="px-4 py-3">Avg Match</th>
                <th className="px-6 py-3 text-right">Days Open</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.jobPerformance.map((row) => (
                <tr key={row.jobId} className="hover:bg-bg-page/60">
                  <td className="px-6 py-3.5">
                    <Link
                      to={`/recruiter/jobs/${row.jobId}/applicants`}
                      className="font-semibold text-text hover:text-primary"
                    >
                      {row.title}
                    </Link>
                    <p className="text-xs text-text-muted">{row.department}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge variant={JOB_STATUS_META[row.status].variant} size="xs">
                      {JOB_STATUS_META[row.status].label}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 tabular-nums">{row.applicants}</td>
                  <td className="px-4 py-3.5 tabular-nums">{row.shortlisted}</td>
                  <td className="px-4 py-3.5 tabular-nums">{row.interviews}</td>
                  <td className="px-4 py-3.5 tabular-nums">
                    {row.applicants > 0 ? `${row.avgMatchScore}%` : '—'}
                  </td>
                  <td className="px-6 py-3.5 text-right tabular-nums text-text-muted">
                    {row.daysOpen}d
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
