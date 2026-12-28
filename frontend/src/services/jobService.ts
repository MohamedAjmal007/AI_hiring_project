import type { CreateJobPayload, Job, JobFilters, JobStatus } from '../types';
import { apiRequest } from './client';

export const jobService = {
  async listJobs(filters: JobFilters = {}): Promise<Job[]> {
    const params = new URLSearchParams();
    if (filters.query?.trim()) params.set('query', filters.query.trim());
    if (filters.location?.trim()) params.set('location', filters.location.trim());
    if (filters.workMode && filters.workMode !== 'all') params.set('workMode', filters.workMode);
    if (filters.employmentType && filters.employmentType !== 'all') {
      params.set('employmentType', filters.employmentType);
    }
    if (filters.experienceLevel && filters.experienceLevel !== 'all') {
      params.set('experienceLevel', filters.experienceLevel);
    }
    if (filters.department && filters.department !== 'all') {
      params.set('department', filters.department);
    }
    if (typeof filters.minSalary === 'number' && filters.minSalary > 0) {
      params.set('minSalary', String(filters.minSalary));
    }
    if (filters.sort) params.set('sort', filters.sort);
    if (filters.includeClosed) params.set('includeClosed', 'true');

    const qs = params.toString();
    return apiRequest<Job[]>(`/jobs${qs ? `?${qs}` : ''}`);
  },

  async getJobById(jobId: string): Promise<Job> {
    return apiRequest<Job>(`/jobs/${encodeURIComponent(jobId)}`);
  },

  async getDepartments(): Promise<string[]> {
    return apiRequest<string[]>('/jobs/departments');
  },

  async createJob(payload: CreateJobPayload, _recruiterId?: string): Promise<Job> {
    return apiRequest<Job>('/jobs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateJob(jobId: string, payload: Partial<CreateJobPayload>): Promise<Job> {
    return apiRequest<Job>(`/jobs/${encodeURIComponent(jobId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async updateJobStatus(jobId: string, status: JobStatus): Promise<Job> {
    return apiRequest<Job>(`/jobs/${encodeURIComponent(jobId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  async deleteJob(jobId: string): Promise<void> {
    return apiRequest<void>(`/jobs/${encodeURIComponent(jobId)}`, {
      method: 'DELETE',
    });
  },
};
