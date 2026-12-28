import { CheckCircle2, FileText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AdvisoryBanner,
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardHeader,
  CardSkeleton,
  ErrorState,
  MatchScoreBadge,
  StatusStepper,
} from '../../components/ui';
import { applicationService, type ApplicationWithJob } from '../../services';
import { formatDate, formatDateTime, STAGE_META } from '../../utils';

export function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [app, setApp] = useState<ApplicationWithJob | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    applicationService
      .getApplicationById(id)
      .then(setApp)
      .catch((err) => {
        setError(
          err && typeof err === 'object' && 'message' in err
            ? String(err.message)
            : 'Unable to load application details.',
        );
      })
      .finally(() => setIsLoading(false));
  }, [id]);

  if (isLoading) {
    return <CardSkeleton rows={7} />;
  }

  if (error || !app) {
    return (
      <div className="space-y-4">
        <Breadcrumbs
          items={[
            { label: 'My Applications', to: '/candidate/applications' },
            { label: 'Not found' },
          ]}
        />
        <ErrorState message={error ?? 'Application not found.'} />
      </div>
    );
  }

  const stageMeta = STAGE_META[app.stage];

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/candidate/dashboard' },
          { label: 'My Applications', to: '/candidate/applications' },
          { label: app.job?.title ?? 'Application' },
        ]}
      />

      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-medium text-primary">{app.job?.company ?? 'Company'}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-text sm:text-3xl">
              {app.job?.title ?? 'Position'}
            </h1>
            <p className="mt-1 text-sm text-text-muted">
              Submitted {formatDate(app.appliedAt)} · Updated {formatDate(app.updatedAt)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <MatchScoreBadge score={app.aiMatch.overallScore} showLabel size="md" />
            <Badge variant={stageMeta.badgeVariant}>{stageMeta.label}</Badge>
          </div>
        </div>

        <div className="mt-6 rounded-[10px] border border-border bg-bg-page p-5">
          <StatusStepper stage={app.stage} />
          <p className="mt-3 text-xs text-text-muted">{stageMeta.description}</p>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader title="Status Timeline" description="History of updates on your application." />
            <ol className="mt-5 space-y-5">
              {[...app.stageHistory].reverse().map((event) => (
                <li key={event.id} className="flex gap-3">
                  <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1 border-b border-border pb-4 last:border-b-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-text">{event.stage}</p>
                      <span className="text-xs text-text-subtle">
                        {formatDateTime(event.timestamp)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-text-muted">{event.note}</p>
                    <p className="mt-1 text-xs text-text-subtle">
                      Updated by {event.actorName} ({event.actorRole})
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <Card>
            <CardHeader title="Your Submission" />
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center gap-2 text-text">
                <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
                <span className="font-medium">{app.resumeFileName ?? 'No file attached'}</span>
              </div>
              <div className="rounded-[8px] border border-border bg-bg-page p-4 leading-relaxed text-text-muted">
                {app.coverNote}
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader
              title="Advisory Skills Snapshot"
              description="Comparison against skills listed on the job posting."
            />
            <div className="mt-4 space-y-4">
              <div>
                <p className="text-xs font-semibold text-success uppercase">
                  Matched Skills ({app.aiMatch.matchedSkills.length})
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {app.aiMatch.matchedSkills.map((skill) => (
                    <Badge key={skill} variant="success" size="xs">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
              {app.aiMatch.missingSkills.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-warning uppercase">
                    Skills to highlight ({app.aiMatch.missingSkills.length})
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {app.aiMatch.missingSkills.map((skill) => (
                      <Badge key={skill} variant="warning" size="xs">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              <AdvisoryBanner compact />
            </div>
          </Card>

          {app.job && (
            <Link to={`/jobs/${app.job.id}`} className="block">
              <Button variant="outline" className="w-full">
                View original job posting
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
