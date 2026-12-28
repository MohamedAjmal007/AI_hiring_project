import { ArrowRight, Search, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AdvisoryBanner,
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardSkeleton,
  EmptyState,
  ErrorState,
  MatchScoreBadge,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { applicationService, jobService, type ApplicationWithJob } from '../../services';
import type { Job, PipelineStage } from '../../types';
import { formatDate, PIPELINE_STAGES } from '../../utils';

export function ApplicantsPage() {
  const { id: jobIdParam } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { success, error: toastError } = useToast();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>(jobIdParam ?? 'all');
  const [stageFilter, setStageFilter] = useState<PipelineStage | 'all'>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'score_desc' | 'score_asc' | 'newest'>('score_desc');
  const [applicants, setApplicants] = useState<ApplicationWithJob[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const debouncedQuery = useDebounce(query, 200);

  useEffect(() => {
    setSelectedJobId(jobIdParam ?? 'all');
  }, [jobIdParam]);

  useEffect(() => {
    jobService
      .listJobs({ includeClosed: true })
      .then(setJobs)
      .catch(() => {});
  }, []);

  const loadApplicants = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await applicationService.listAllApplications({
        jobId: selectedJobId,
        stage: stageFilter,
        query: debouncedQuery,
        sort,
      });
      setApplicants(data);
    } catch (err) {
      setError(
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Unable to load applicants.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadApplicants();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedJobId, stageFilter, debouncedQuery, sort]);

  const handleStageChange = async (app: ApplicationWithJob, nextStage: PipelineStage) => {
    if (!user || app.stage === nextStage) return;
    try {
      const updated = await applicationService.updateStage(app.id, nextStage, user);
      setApplicants((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      success('Stage updated', `${app.candidateName} moved to ${nextStage}.`);
    } catch {
      toastError('Could not update stage');
    }
  };

  const selectedJob = jobs.find((j) => j.id === selectedJobId);

  return (
    <div className="space-y-6">
      {jobIdParam && selectedJob && (
        <Breadcrumbs
          items={[
            { label: 'Jobs', to: '/recruiter/jobs' },
            { label: selectedJob.title },
            { label: 'Applicants' },
          ]}
        />
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
            {selectedJob ? `Applicants · ${selectedJob.title}` : 'Ranked Applicants'}
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            Sorted by advisory AI skill match. Recruiters review full context and decide every stage move.
          </p>
        </div>
        <Link to="/recruiter/pipeline">
          <Button variant="outline" size="sm">
            Pipeline Board
          </Button>
        </Link>
      </div>

      <AdvisoryBanner compact />

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-subtle"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search candidates or skills"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, headline, or skill..."
              className="h-10 w-full rounded-[8px] border border-border bg-bg-page pr-3.5 pl-10 text-sm text-text focus:border-primary focus:bg-surface focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter by job"
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="h-10 rounded-[8px] border border-border bg-surface px-3 text-sm text-text focus:border-primary focus:outline-none md:col-span-3"
          >
            <option value="all">All jobs</option>
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by stage"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as PipelineStage | 'all')}
            className="h-10 rounded-[8px] border border-border bg-surface px-3 text-sm text-text focus:border-primary focus:outline-none md:col-span-2"
          >
            <option value="all">All stages</option>
            {PIPELINE_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </select>
          <select
            aria-label="Sort applicants"
            value={sort}
            onChange={(e) => setSort(e.target.value as 'score_desc' | 'score_asc' | 'newest')}
            className="h-10 rounded-[8px] border border-border bg-surface px-3 text-sm text-text focus:border-primary focus:outline-none md:col-span-3"
          >
            <option value="score_desc">Advisory match (High → Low)</option>
            <option value="score_asc">Advisory match (Low → High)</option>
            <option value="newest">Most recently applied</option>
          </select>
        </div>
      </Card>

      {isLoading ? (
        <CardSkeleton rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadApplicants()} />
      ) : applicants.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No applicants match these filters"
          description="Try broadening your search, selecting another role, or checking another pipeline stage."
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="thin-scroll overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-bg-page text-xs font-semibold tracking-wide text-text-subtle uppercase">
                  <th className="px-5 py-3.5">Candidate</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Advisory Score</th>
                  <th className="px-4 py-3.5">Matched / Missing</th>
                  <th className="px-4 py-3.5">Stage</th>
                  <th className="px-5 py-3.5 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {applicants.map((app) => (
                  <tr key={app.id} className="transition-colors hover:bg-bg-page/60">
                    <td className="px-5 py-4">
                      <Link
                        to={`/recruiter/candidates/${app.id}`}
                        className="font-semibold text-text hover:text-primary"
                      >
                        {app.candidateName}
                      </Link>
                      <p className="mt-0.5 text-xs text-text-muted">
                        {app.yearsExperience} yrs · {app.candidateLocation} · Applied {formatDate(app.appliedAt)}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-xs font-medium text-text">
                      {app.job?.title ?? '—'}
                    </td>
                    <td className="px-4 py-4">
                      <MatchScoreBadge score={app.aiMatch.overallScore} showLabel />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-1">
                        {app.aiMatch.matchedSkills.slice(0, 2).map((s) => (
                          <Badge key={s} variant="success" size="xs">
                            {s}
                          </Badge>
                        ))}
                        {app.aiMatch.missingSkills.slice(0, 1).map((s) => (
                          <Badge key={s} variant="danger" size="xs">
                            Missing: {s}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <select
                        aria-label={`Pipeline stage for ${app.candidateName}`}
                        value={app.stage}
                        onChange={(e) => void handleStageChange(app, e.target.value as PipelineStage)}
                        className="h-8 rounded-[6px] border border-border bg-surface px-2 text-xs font-medium text-text focus:border-primary focus:outline-none"
                      >
                        {PIPELINE_STAGES.map((stage) => (
                          <option key={stage} value={stage}>
                            {stage}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link to={`/recruiter/candidates/${app.id}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                        >
                          Details
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
