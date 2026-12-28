import { CheckCircle2, Circle, Lock, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge, Button, Card, CardSkeleton } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { careerPrepService } from '../../services';
import type { RoadmapTask } from '../../types/careerPrep';
import { cn } from '../../utils';

export function SkillRoadmapPage() {
  const { user } = useAuth();
  const { success } = useToast();
  const [tasks, setTasks] = useState<RoadmapTask[]>([]);
  const [weekFilter, setWeekFilter] = useState<number | 'all'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    if (!user) return;
    careerPrepService
      .getRoadmap(user.id)
      .then(setTasks)
      .finally(() => setIsLoading(false));
  }, [user]);

  const handleToggle = async (taskId: string) => {
    if (!user) return;
    const updated = await careerPrepService.toggleRoadmapTask(user.id, taskId);
    setTasks(updated);
  };

  const handleRefresh = async () => {
    if (!user) return;
    setIsRefreshing(true);
    try {
      const latestAnalysis = await careerPrepService.getLatestResumeAnalysis(user.id);
      const updated = await careerPrepService.regenerateRoadmap(
        user.id,
        latestAnalysis?.missingKeywords ?? [],
      );
      setTasks(updated);
      success('Roadmap refreshed', 'Checklist rebuilt from your latest missing skills.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const completed = tasks.filter((t) => t.completed).length;
  const percent = tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0;
  const weeks = Array.from(new Set(tasks.map((t) => t.week))).sort((a, b) => a - b);
  const visibleWeeks = weekFilter === 'all' ? weeks : weeks.filter((w) => w === weekFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge variant="neutral" size="xs">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Private to you
          </Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-text sm:text-3xl">
            Skill Roadmap
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Weekly checklist generated from missing skills across open roles and your latest Resume
            Analyzer run.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className="h-4 w-4" />}
          isLoading={isRefreshing}
          onClick={() => void handleRefresh()}
        >
          Rebuild from missing skills
        </Button>
      </div>

      {/* Progress summary */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-text">Overall Roadmap Completion</p>
            <p className="text-xs text-text-muted">
              {completed} of {tasks.length} checklist items completed
            </p>
          </div>
          <span className="text-2xl font-bold text-primary tabular-nums">{percent}%</span>
        </div>
        <div className="mt-3 h-2.5 rounded-full bg-slate-100">
          <div
            className="h-2.5 rounded-full bg-primary transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>
      </Card>

      {/* Week filter */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setWeekFilter('all')}
          className={cn(
            'cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
            weekFilter === 'all'
              ? 'border-primary bg-primary text-white'
              : 'border-border bg-surface text-text-muted hover:bg-sidebar-hover',
          )}
        >
          All Weeks
        </button>
        {weeks.map((week) => (
          <button
            key={week}
            type="button"
            onClick={() => setWeekFilter(week)}
            className={cn(
              'cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
              weekFilter === week
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-surface text-text-muted hover:bg-sidebar-hover',
            )}
          >
            Week {week}
          </button>
        ))}
      </div>

      {isLoading ? (
        <CardSkeleton rows={6} />
      ) : (
        <div className="space-y-5">
          {visibleWeeks.map((week) => {
            const weekTasks = tasks.filter((t) => t.week === week);
            const weekDone = weekTasks.filter((t) => t.completed).length;
            return (
              <Card key={week}>
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <h2 className="text-lg font-semibold text-text">Week {week}</h2>
                  <Badge variant={weekDone === weekTasks.length ? 'success' : 'neutral'} size="xs">
                    {weekDone} / {weekTasks.length} done
                  </Badge>
                </div>
                <ul className="mt-3 divide-y divide-border">
                  {weekTasks.map((task) => (
                    <li key={task.id} className="py-3.5">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={task.completed}
                        onClick={() => void handleToggle(task.id)}
                        className="flex w-full cursor-pointer items-start gap-3 text-left"
                      >
                        {task.completed ? (
                          <CheckCircle2
                            className="mt-0.5 h-5 w-5 shrink-0 text-success"
                            aria-hidden="true"
                          />
                        ) : (
                          <Circle
                            className="mt-0.5 h-5 w-5 shrink-0 text-text-subtle"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={cn(
                                'text-sm font-medium',
                                task.completed ? 'text-text-subtle line-through' : 'text-text',
                              )}
                            >
                              {task.title}
                            </span>
                            <Badge variant="primary" size="xs">
                              {task.skill}
                            </Badge>
                          </div>
                          <p className="mt-0.5 text-xs text-text-muted">
                            {task.resourceHint} · ~{task.estimatedHours} hrs
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
