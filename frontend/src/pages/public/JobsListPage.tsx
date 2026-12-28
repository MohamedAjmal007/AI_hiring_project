import { ArrowRight, Briefcase, MapPin, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardSkeleton,
  EmptyState,
  ErrorState,
  SalaryRange,
} from '../../components/ui';
import { useDebounce } from '../../hooks/useDebounce';
import { jobService } from '../../services';
import type { EmploymentType, ExperienceLevel, Job, JobFilters, WorkMode } from '../../types';
import {
  EXPERIENCE_LABEL,
  formatRelativeDays,
  WORK_MODE_LABEL,
} from '../../utils';

export function JobsListPage() {
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [workMode, setWorkMode] = useState<WorkMode | 'all'>('all');
  const [employmentType, setEmploymentType] = useState<EmploymentType | 'all'>('all');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel | 'all'>('all');
  const [department, setDepartment] = useState<string>('all');
  const [sort, setSort] = useState<JobFilters['sort']>('newest');
  const [departments, setDepartments] = useState<string[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const debouncedQuery = useDebounce(query, 220);
  const debouncedLocation = useDebounce(location, 220);

  useEffect(() => {
    jobService
      .getDepartments()
      .then(setDepartments)
      .catch(() => {});
  }, []);

  const fetchJobs = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await jobService.listJobs({
        query: debouncedQuery,
        location: debouncedLocation,
        workMode,
        employmentType,
        experienceLevel,
        department,
        sort,
      });
      setJobs(data);
    } catch (err) {
      setError(
        err && typeof err === 'object' && 'message' in err
          ? String(err.message)
          : 'Unable to load open positions right now.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [debouncedQuery, debouncedLocation, workMode, employmentType, experienceLevel, department, sort]);

  useEffect(() => {
    void fetchJobs();
  }, [fetchJobs]);

  const activeFilterCount = [
    workMode !== 'all',
    employmentType !== 'all',
    experienceLevel !== 'all',
    department !== 'all',
    Boolean(location.trim()),
  ].filter(Boolean).length;

  const clearFilters = () => {
    setQuery('');
    setLocation('');
    setWorkMode('all');
    setEmploymentType('all');
    setExperienceLevel('all');
    setDepartment('all');
    setSort('newest');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-text">Open Roles</h1>
          <p className="mt-1.5 text-base text-text-muted">
            Explore transparent job postings with clear salary ranges and required skills.
          </p>
        </div>
        <p className="text-sm font-medium text-text-muted">
          {isLoading ? 'Loading positions...' : `${jobs.length} open ${jobs.length === 1 ? 'role' : 'roles'}`}
        </p>
      </div>

      {/* Search & filter bar */}
      <Card className="mt-6 p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-subtle"
              aria-hidden="true"
            />
            <label htmlFor="jobs-search" className="sr-only">
              Search roles, companies, or skills
            </label>
            <input
              id="jobs-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, company, or skill (e.g. React, Python)"
              className="h-11 w-full rounded-[8px] border border-border bg-bg-page pr-3.5 pl-10 text-sm text-text placeholder:text-text-subtle focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="relative lg:w-64">
            <MapPin
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-text-subtle"
              aria-hidden="true"
            />
            <label htmlFor="jobs-location" className="sr-only">
              Filter by location
            </label>
            <input
              id="jobs-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (e.g. Remote, SF)"
              className="h-11 w-full rounded-[8px] border border-border bg-bg-page pr-3.5 pl-10 text-sm text-text placeholder:text-text-subtle focus:border-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              leftIcon={<SlidersHorizontal className="h-4 w-4" />}
              onClick={() => setShowFilters((v) => !v)}
              className="lg:hidden"
            >
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </Button>
            <label htmlFor="jobs-sort" className="sr-only">
              Sort jobs
            </label>
            <select
              id="jobs-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as JobFilters['sort'])}
              className="h-11 flex-1 rounded-[8px] border border-border bg-surface px-3 text-sm text-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 lg:w-44 lg:flex-none"
            >
              <option value="newest">Newest first</option>
              <option value="salary_desc">Highest salary</option>
              <option value="salary_asc">Lowest salary</option>
              <option value="applicants_desc">Most popular</option>
            </select>
          </div>
        </div>

        <div
          className={`${showFilters ? 'grid' : 'hidden'} mt-4 grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-2 lg:grid lg:grid-cols-5`}
        >
          <select
            aria-label="Work mode filter"
            value={workMode}
            onChange={(e) => setWorkMode(e.target.value as WorkMode | 'all')}
            className="h-10 rounded-[8px] border border-border bg-surface px-3 text-sm text-text focus:border-primary focus:outline-none"
          >
            <option value="all">All work modes</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">On-site</option>
          </select>

          <select
            aria-label="Employment type filter"
            value={employmentType}
            onChange={(e) => setEmploymentType(e.target.value as EmploymentType | 'all')}
            className="h-10 rounded-[8px] border border-border bg-surface px-3 text-sm text-text focus:border-primary focus:outline-none"
          >
            <option value="all">All job types</option>
            <option value="full-time">Full-time</option>
            <option value="part-time">Part-time</option>
            <option value="contract">Contract</option>
            <option value="internship">Internship</option>
          </select>

          <select
            aria-label="Experience level filter"
            value={experienceLevel}
            onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel | 'all')}
            className="h-10 rounded-[8px] border border-border bg-surface px-3 text-sm text-text focus:border-primary focus:outline-none"
          >
            <option value="all">All levels</option>
            <option value="entry">Entry level</option>
            <option value="mid">Mid level</option>
            <option value="senior">Senior</option>
            <option value="lead">Lead / Staff</option>
          </select>

          <select
            aria-label="Department filter"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="h-10 rounded-[8px] border border-border bg-surface px-3 text-sm text-text focus:border-primary focus:outline-none"
          >
            <option value="all">All departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          <Button
            variant="ghost"
            leftIcon={<RotateCcw className="h-4 w-4" />}
            onClick={clearFilters}
            disabled={!query && activeFilterCount === 0 && sort === 'newest'}
          >
            Clear filters
          </Button>
        </div>
      </Card>

      {/* Results */}
      <div className="mt-6">
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <CardSkeleton rows={4} />
            <CardSkeleton rows={4} />
            <CardSkeleton rows={4} />
            <CardSkeleton rows={4} />
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void fetchJobs()} />
        ) : jobs.length === 0 ? (
          <EmptyState
            icon={<Briefcase className="h-6 w-6" />}
            title="No matching roles found"
            description="Try widening your search keywords or resetting a few filters to see more open positions."
            action={
              <Button variant="outline" onClick={clearFilters}>
                Reset all filters
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {jobs.map((job) => (
              <Card
                key={job.id}
                interactive
                className="flex flex-col justify-between gap-4 p-6"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-primary">{job.company}</p>
                      <h2 className="mt-0.5 text-lg font-semibold text-text">
                        <Link
                          to={`/jobs/${job.id}`}
                          className="transition-colors hover:text-primary"
                        >
                          {job.title}
                        </Link>
                      </h2>
                    </div>
                    <Badge variant="neutral" size="xs">
                      {WORK_MODE_LABEL[job.workMode]}
                    </Badge>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-text-muted">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-text-subtle" aria-hidden="true" />
                      {job.location}
                    </span>
                    <span className="capitalize">{job.employmentType.replace('-', ' ')}</span>
                    <span>{EXPERIENCE_LABEL[job.experienceLevel]}</span>
                    <span>{formatRelativeDays(job.postedAt)}</span>
                  </div>

                  <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-text-muted">
                    {job.summary}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {job.skills.slice(0, 4).map((skill) => (
                      <Badge key={skill} variant="primary" size="xs">
                        {skill}
                      </Badge>
                    ))}
                    {job.skills.length > 4 && (
                      <Badge variant="neutral" size="xs">
                        +{job.skills.length - 4} more
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <SalaryRange min={job.salaryMin} max={job.salaryMax} currency={job.currency} />
                  <Link to={`/jobs/${job.id}`}>
                    <Button
                      variant="outline"
                      size="sm"
                      rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                    >
                      View details
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
