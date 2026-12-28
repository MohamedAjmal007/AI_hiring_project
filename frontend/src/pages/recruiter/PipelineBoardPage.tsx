import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AdvisoryBanner,
  Badge,
  CardSkeleton,
  ErrorState,
  MatchScoreBadge,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { applicationService, jobService, type ApplicationWithJob } from '../../services';
import type { Job, PipelineStage } from '../../types';
import { cn, PIPELINE_STAGES, STAGE_META } from '../../utils';

export function PipelineBoardPage() {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>('all');
  const [applications, setApplications] = useState<ApplicationWithJob[]>([]);
  const [draggedAppId, setDraggedAppId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<PipelineStage | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    jobService
      .listJobs({ includeClosed: true })
      .then(setJobs)
      .catch(() => {});
  }, []);

  const loadBoard = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await applicationService.listAllApplications({
        jobId: selectedJobId,
        sort: 'score_desc',
      });
      setApplications(data);
    } catch (err) {
      setError(
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Unable to load hiring pipeline.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadBoard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedJobId]);

  const moveCard = async (appId: string, nextStage: PipelineStage) => {
    if (!user) return;
    const current = applications.find((a) => a.id === appId);
    if (!current || current.stage === nextStage) return;

    // Optimistic update
    const prev = [...applications];
    setApplications((list) =>
      list.map((a) => (a.id === appId ? { ...a, stage: nextStage } : a)),
    );

    try {
      await applicationService.updateStage(appId, nextStage, user);
      success('Pipeline updated', `${current.candidateName} moved to ${nextStage}.`);
    } catch {
      setApplications(prev);
      toastError('Could not move candidate');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
            Pipeline Board
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Drag candidates between stages or use the stage selector on each card for keyboard control.
          </p>
        </div>
        <select
          aria-label="Filter pipeline by job"
          value={selectedJobId}
          onChange={(e) => setSelectedJobId(e.target.value)}
          className="h-10 rounded-[8px] border border-border bg-surface px-3 text-sm text-text focus:border-primary focus:outline-none sm:w-64"
        >
          <option value="all">All roles</option>
          {jobs.map((job) => (
            <option key={job.id} value={job.id}>
              {job.title}
            </option>
          ))}
        </select>
      </div>

      <AdvisoryBanner compact />

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-5">
          {PIPELINE_STAGES.map((s) => (
            <CardSkeleton key={s} rows={3} />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadBoard()} />
      ) : (
        <div className="thin-scroll flex gap-4 overflow-x-auto pb-4">
          {PIPELINE_STAGES.map((stage) => {
            const meta = STAGE_META[stage];
            const items = applications.filter((a) => a.stage === stage);
            const isOver = dragOverStage === stage;

            return (
              <section
                key={stage}
                aria-label={`${meta.label} column`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStage(stage);
                }}
                onDragLeave={() => setDragOverStage(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverStage(null);
                  const id = draggedAppId || e.dataTransfer.getData('text/plain');
                  if (id) void moveCard(id, stage);
                  setDraggedAppId(null);
                }}
                className={cn(
                  'flex w-[280px] shrink-0 flex-col rounded-[12px] border bg-slate-100/70 p-3 transition-colors',
                  isOver ? 'border-primary bg-primary-soft/60' : 'border-border',
                )}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={cn('h-2.5 w-2.5 rounded-full', meta.dotColor)} aria-hidden="true" />
                    <h2 className="text-sm font-semibold text-text">{meta.label}</h2>
                  </div>
                  <Badge variant="neutral" size="xs">
                    {items.length}
                  </Badge>
                </div>

                <div className="flex flex-1 flex-col gap-3">
                  {items.length === 0 ? (
                    <div className="rounded-[10px] border border-dashed border-border-strong px-3 py-6 text-center text-xs text-text-subtle">
                      Drop candidate here
                    </div>
                  ) : (
                    items.map((app) => (
                      <article
                        key={app.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggedAppId(app.id);
                          e.dataTransfer.setData('text/plain', app.id);
                        }}
                        onDragEnd={() => {
                          setDraggedAppId(null);
                          setDragOverStage(null);
                        }}
                        className={cn(
                          'cursor-grab rounded-[10px] border border-border bg-surface p-3.5 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-card-hover)] active:cursor-grabbing',
                          draggedAppId === app.id && 'opacity-60',
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/recruiter/candidates/${app.id}`}
                            className="text-sm font-semibold text-text hover:text-primary"
                          >
                            {app.candidateName}
                          </Link>
                          <MatchScoreBadge score={app.aiMatch.overallScore} />
                        </div>
                        <p className="mt-1 truncate text-xs text-text-muted">
                          {app.job?.title ?? 'Role'}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-1">
                          {app.aiMatch.matchedSkills.slice(0, 2).map((s) => (
                            <Badge key={s} variant="primary" size="xs">
                              {s}
                            </Badge>
                          ))}
                        </div>
                        <div className="mt-3 border-t border-border pt-2.5">
                          <label htmlFor={`move-${app.id}`} className="sr-only">
                            Move {app.candidateName} to stage
                          </label>
                          <select
                            id={`move-${app.id}`}
                            value={app.stage}
                            onChange={(e) =>
                              void moveCard(app.id, e.target.value as PipelineStage)
                            }
                            className="h-8 w-full rounded-[6px] border border-border bg-bg-page px-2 text-xs font-medium text-text focus:border-primary focus:outline-none"
                          >
                            {PIPELINE_STAGES.map((s) => (
                              <option key={s} value={s}>
                                Stage: {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
