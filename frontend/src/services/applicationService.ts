import type {
  Application,
  CreateApplicationPayload,
  Job,
  PipelineStage,
  User,
} from '../types';
import { apiRequest } from './client';

export interface ApplicationWithJob extends Application {
  job: Job | null;
}

export const applicationService = {
  async listCandidateApplications(_candidateId: string): Promise<ApplicationWithJob[]> {
    return apiRequest<ApplicationWithJob[]>('/applications/me');
  },

  async listAllApplications(filters?: {
    jobId?: string;
    stage?: PipelineStage | 'all';
    query?: string;
    sort?: 'score_desc' | 'score_asc' | 'newest';
  }): Promise<ApplicationWithJob[]> {
    const params = new URLSearchParams();
    if (filters?.jobId && filters.jobId !== 'all') params.set('jobId', filters.jobId);
    if (filters?.stage && filters.stage !== 'all') params.set('stage', filters.stage);
    if (filters?.query?.trim()) params.set('query', filters.query.trim());
    if (filters?.sort) params.set('sort', filters.sort);
    const qs = params.toString();
    return apiRequest<ApplicationWithJob[]>(`/applications${qs ? `?${qs}` : ''}`);
  },

  async getApplicationById(applicationId: string): Promise<ApplicationWithJob> {
    return apiRequest<ApplicationWithJob>(`/applications/${encodeURIComponent(applicationId)}`);
  },

  async hasApplied(_candidateId: string, jobId: string): Promise<boolean> {
    const apps = await apiRequest<ApplicationWithJob[]>('/applications/me');
    return apps.some((a) => a.jobId === jobId);
  },

  async submitApplication(
    _user: User,
    payload: CreateApplicationPayload,
  ): Promise<ApplicationWithJob> {
    return apiRequest<ApplicationWithJob>('/applications', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateStage(
    applicationId: string,
    stage: PipelineStage,
    _actor: User,
    note?: string,
  ): Promise<ApplicationWithJob> {
    return apiRequest<ApplicationWithJob>(
      `/applications/${encodeURIComponent(applicationId)}/stage`,
      {
        method: 'PATCH',
        body: JSON.stringify({ stage, note }),
      },
    );
  },

  async addRecruiterNote(
    applicationId: string,
    _authorName: string,
    content: string,
  ): Promise<ApplicationWithJob> {
    return apiRequest<ApplicationWithJob>(
      `/applications/${encodeURIComponent(applicationId)}/notes`,
      {
        method: 'POST',
        body: JSON.stringify({ content }),
      },
    );
  },
};
