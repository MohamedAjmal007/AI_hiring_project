import { ArrowRight, FileText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AdvisoryBanner,
  Badge,
  Button,
  Card,
  CardSkeleton,
  EmptyState,
  ErrorState,
  MatchScoreBadge,
  StatusStepper,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { applicationService, type ApplicationWithJob } from '../../services';
import type { PipelineStage } from '../../types';
import { formatDate, PIPELINE_STAGES, STAGE_META } from '../../utils';

export function MyApplicationsPage() {
  const { user } = useAuth();
  const [applications, setApplications] = useState<ApplicationWithJob[]>([]);
  const [stageFilter, setStageFilter] = useState<PipelineStage | 'all'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await applicationService.listCandidateApplications(user.id);
      setApplications(data);
    } catch (err) {
      setError(
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Unable to load applications.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const filtered =
    stageFilter === 'all'
      ? applications
      : applications.filter((a) => a.stage === stageFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
            My Applications
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Follow every role through Applied, Screening, Interview, and Offer stages.
          </p>
        </div>
        <Link to="/jobs">
          <Button variant="primary" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
            Find more roles
          </Button>
        </Link>
      </div>

      {/* Stage filter pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStageFilter('all')}
          className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            stageFilter === 'all'
              ? 'border-primary bg-primary text-white'
              : 'border-border bg-surface text-text-muted hover:bg-bg-page'
          }`}
        >
          All ({applications.length})
        </button>
        {PIPELINE_STAGES.map((stage) => {
          const count = applications.filter((a) => a.stage === stage).length;
          return (
            <button
              key={stage}
              type="button"
              onClick={() => setStageFilter(stage)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                stageFilter === stage
                  ? 'border-primary bg-primary text-white'
                  : 'border-border bg-surface text-text-muted hover:bg-bg-page'
              }`}
            >
              {stage} ({count})
            </button>
          );
        })}
      </div>

      <AdvisoryBanner compact />

      {isLoading ? (
        <div className="space-y-4">
          <CardSkeleton rows={4} />
          <CardSkeleton rows={4} />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title={applications.length === 0 ? 'No applications yet' : 'No applications in this stage'}
          description={
            applications.length === 0
              ? 'Browse open positions and submit your first application to start tracking.'
              : 'Select another stage filter to view your other applications.'
          }
          action={
            applications.length === 0 ? (
              <Link to="/jobs">
                <Button size="sm">Browse Open Roles</Button>
              </Link>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setStageFilter('all')}>
                Show all stages
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => {
            const meta = STAGE_META[app.stage];
            return (
              <Card key={app.id} interactive className="p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-medium text-primary">
                      {app.job?.company ?? 'Company'}
                    </p>
                    <h2 className="mt-0.5 text-lg font-semibold text-text">
                      <Link
                        to={`/candidate/applications/${app.id}`}
                        className="hover:text-primary"
                      >
                        {app.job?.title ?? 'Role'}
                      </Link>
                    </h2>
                    <p className="mt-1 text-xs text-text-muted">
                      Applied {formatDate(app.appliedAt)} · Last updated {formatDate(app.updatedAt)}
                      {app.resumeFileName ? ` · ${app.resumeFileName}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <MatchScoreBadge score={app.aiMatch.overallScore} showLabel />
                    <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
                  </div>
                </div>

                <div className="mt-5 border-t border-border pt-5">
                  <StatusStepper stage={app.stage} />
                </div>

                <div className="mt-4 flex justify-end">
                  <Link to={`/candidate/applications/${app.id}`}>
                    <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                      View timeline
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
