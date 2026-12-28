import { Edit2, PlusCircle, Search, Trash2, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardSkeleton,
  EmptyState,
  ErrorState,
  Modal,
  SalaryRange,
} from '../../components/ui';
import { useToast } from '../../context/ToastContext';
import { jobService } from '../../services';
import type { Job, JobStatus } from '../../types';
import { formatDate, JOB_STATUS_META, WORK_MODE_LABEL } from '../../utils';

export function ManageJobsPage() {
  const { success, error: toastError } = useToast();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<JobStatus | 'all'>('all');
  const [deleteTarget, setDeleteTarget] = useState<Job | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await jobService.listJobs({ includeClosed: true, sort: 'newest' });
      setJobs(data);
    } catch (err) {
      setError(
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Unable to load job postings.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleStatusChange = async (job: Job, nextStatus: JobStatus) => {
    try {
      const updated = await jobService.updateJobStatus(job.id, nextStatus);
      setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
      success('Job status updated', `${job.title} is now ${JOB_STATUS_META[nextStatus].label}.`);
    } catch {
      toastError('Could not update job status');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await jobService.deleteJob(deleteTarget.id);
      setJobs((prev) => prev.filter((j) => j.id !== deleteTarget.id));
      success('Job deleted', `"${deleteTarget.title}" was removed.`);
      setDeleteTarget(null);
    } catch {
      toastError('Could not delete job');
    }
  };

  const filtered = jobs.filter((job) => {
    if (statusFilter !== 'all' && job.status !== statusFilter) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        job.title.toLowerCase().includes(q) ||
        job.department.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">Manage Jobs</h1>
          <p className="mt-1 text-sm text-text-muted">
            Create, edit, pause, or review applicants across all job requisitions.
          </p>
        </div>
        <Link to="/recruiter/jobs/new">
          <Button variant="primary" leftIcon={<PlusCircle className="h-4 w-4" />}>
            Create Job
          </Button>
        </Link>
      </div>

      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-subtle"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search job postings"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by job title, department, or location..."
              className="h-10 w-full rounded-[8px] border border-border bg-bg-page pr-3.5 pl-10 text-sm text-text focus:border-primary focus:bg-surface focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter by job status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as JobStatus | 'all')}
            className="h-10 rounded-[8px] border border-border bg-surface px-3 text-sm text-text focus:border-primary focus:outline-none sm:w-44"
          >
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="paused">Paused</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </Card>

      {isLoading ? (
        <CardSkeleton rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No jobs match your filters"
          description="Try clearing your search or create a new job opening."
          action={
            <Link to="/recruiter/jobs/new">
              <Button size="sm">Create Job</Button>
            </Link>
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="thin-scroll overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-bg-page text-xs font-semibold tracking-wide text-text-subtle uppercase">
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Department</th>
                  <th className="px-4 py-3.5">Salary</th>
                  <th className="px-4 py-3.5">Applicants</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((job) => (
                  <tr key={job.id} className="transition-colors hover:bg-bg-page/60">
                    <td className="px-5 py-4">
                      <Link
                        to={`/recruiter/jobs/${job.id}/applicants`}
                        className="font-semibold text-text hover:text-primary"
                      >
                        {job.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-text-muted">
                        {job.location} · {WORK_MODE_LABEL[job.workMode]} · Posted {formatDate(job.postedAt)}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <Badge variant="neutral" size="xs">
                        {job.department}
                      </Badge>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <SalaryRange
                        min={job.salaryMin}
                        max={job.salaryMax}
                        currency={job.currency}
                        size="xs"
                      />
                    </td>
                    <td className="px-4 py-4">
                      <Link
                        to={`/recruiter/jobs/${job.id}/applicants`}
                        className="inline-flex items-center gap-1.5 font-semibold text-primary hover:text-primary-hover"
                      >
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {job.applicantCount}
                      </Link>
                    </td>
                    <td className="px-4 py-4">
                      <select
                        aria-label={`Status for ${job.title}`}
                        value={job.status}
                        onChange={(e) => void handleStatusChange(job, e.target.value as JobStatus)}
                        className="h-8 rounded-[6px] border border-border bg-surface px-2 text-xs font-medium text-text focus:border-primary focus:outline-none"
                      >
                        <option value="open">Open</option>
                        <option value="paused">Paused</option>
                        <option value="closed">Closed</option>
                      </select>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link to={`/recruiter/jobs/${job.id}/edit`}>
                          <Button variant="outline" size="sm" leftIcon={<Edit2 className="h-3.5 w-3.5" />}>
                            Edit
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete ${job.title}`}
                          onClick={() => setDeleteTarget(job)}
                        >
                          <Trash2 className="h-4 w-4 text-danger" aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete job posting?"
        description="This removes the role from the public board and recruiter management list."
        size="sm"
      >
        <p className="text-sm text-text-muted">
          Are you sure you want to delete <strong className="text-text">{deleteTarget?.title}</strong>?
          This action cannot be undone in this session.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleteTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => void handleDelete()}>
            Delete job
          </Button>
        </div>
      </Modal>
    </div>
  );
}
