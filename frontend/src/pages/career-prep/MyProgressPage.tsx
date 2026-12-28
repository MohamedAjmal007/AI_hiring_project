import {
  BookOpenCheck,
  FileSearch,
  Lock,
  Map,
  MessageSquareText,
  TrendingUp,
} from 'lucide-react';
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
  Badge,
  Button,
  Card,
  CardHeader,
  CardSkeleton,
  StatCard,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { careerPrepService } from '../../services';
import type { ReadinessBreakdown } from '../../types/careerPrep';

export function MyProgressPage() {
  const { user } = useAuth();
  const [data, setData] = useState<ReadinessBreakdown | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    careerPrepService
      .getReadinessBreakdown(user.id)
      .then(setData)
      .finally(() => setIsLoading(false));
  }, [user]);

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <CardSkeleton rows={3} />
        <CardSkeleton rows={5} />
      </div>
    );
  }

  const componentChartData = [
    { name: 'Quizzes', score: data.quizAvg },
    { name: 'Resume', score: data.resumeScore },
    { name: 'Roadmap', score: data.roadmapPercent },
    { name: 'Mock Int.', score: data.mockScore },
    { name: 'Profile', score: data.profilePercent },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge variant="neutral" size="xs">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Private to you
          </Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-text sm:text-3xl">
            My Progress
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Your private Readiness Score and Career Prep breakdown. Never shared with recruiters.
          </p>
        </div>
        <Link to="/candidate/career-prep/quizzes">
          <Button variant="primary" size="sm">
            Practice a Quiz
          </Button>
        </Link>
      </div>

      {/* Readiness Score + Explicit Formula */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wide text-primary uppercase">
              Sample Analysis · Overall Readiness
            </p>
            <h2 className="mt-1 text-xl font-bold text-text">Readiness Score</h2>
            <p className="mt-2 rounded-[8px] border border-border bg-bg-page px-3.5 py-2 font-mono text-xs text-text-muted">
              {data.formulaLabel}
            </p>
          </div>
          <div className="flex shrink-0 items-baseline gap-1 rounded-[12px] border border-primary-border bg-primary-soft px-6 py-4">
            <span className="text-4xl font-bold text-primary tabular-nums">
              {data.overallScore}
            </span>
            <span className="text-sm font-semibold text-text-muted">/ 100</span>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Quiz Average"
          value={`${data.quizAvg}%`}
          icon={<BookOpenCheck className="h-5 w-5" />}
          hint={`${data.quizCount} attempt(s) · 30% weight`}
        />
        <StatCard
          label="Resume Score"
          value={`${data.resumeScore}/100`}
          icon={<FileSearch className="h-5 w-5" />}
          hint="Latest run · 25% weight"
        />
        <StatCard
          label="Skill Roadmap"
          value={`${data.roadmapPercent}%`}
          icon={<Map className="h-5 w-5" />}
          hint={`${data.completedRoadmapTasks}/${data.totalRoadmapTasks} tasks · 20% weight`}
        />
        <StatCard
          label="Mock Interviews"
          value={`${data.mockScore}/100`}
          icon={<MessageSquareText className="h-5 w-5" />}
          hint={`${data.mockCount} answer(s) · 15% weight`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Readiness Components"
            description="Your current score across each weighted input."
          />
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={componentChartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Bar dataKey="score" name="Score" fill="#4F46E5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Progress Trend"
            description="Trajectory based on your completed practice activities."
            action={<TrendingUp className="h-4 w-4 text-success" aria-hidden="true" />}
          />
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.weeklyTrend} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="week" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #E2E8F0', fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="score"
                  name="Readiness"
                  stroke="#4F46E5"
                  fill="#EEF2FF"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
