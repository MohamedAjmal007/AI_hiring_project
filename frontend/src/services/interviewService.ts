import type { CreateInterviewPayload, Interview, InterviewStatus, User } from '../types';
import { normalizeGoogleMeetLink } from '../utils';
import { apiRequest } from './client';

export const interviewService = {
  async listInterviews(options?: { candidateId?: string; jobId?: string }): Promise<Interview[]> {
    const params = new URLSearchParams();
    if (options?.jobId && options.jobId !== 'all') params.set('jobId', options.jobId);
    const qs = params.toString();
    return apiRequest<Interview[]>(`/interviews${qs ? `?${qs}` : ''}`);
  },

  async scheduleInterview(payload: CreateInterviewPayload, _actor: User): Promise<Interview> {
    const parsedDate = new Date(payload.scheduledAt);
    const scheduledIso = Number.isNaN(parsedDate.getTime())
      ? payload.scheduledAt
      : parsedDate.toISOString();

    const normalized = normalizeGoogleMeetLink(payload.meetingLink);

    return apiRequest<Interview>('/interviews', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        scheduledAt: scheduledIso,
        locationOrLink: payload.locationOrLink?.trim() || '',
        meetingLink: normalized.value,
      }),
    });
  },

  async updateMeetingLink(interviewId: string, meetingLink: string | null): Promise<Interview> {
    const normalized = normalizeGoogleMeetLink(meetingLink);
    return apiRequest<Interview>(`/interviews/${encodeURIComponent(interviewId)}/link`, {
      method: 'PATCH',
      body: JSON.stringify({ meetingLink: normalized.value }),
    });
  },

  async updateInterviewStatus(
    interviewId: string,
    status: InterviewStatus,
    responseNote?: string,
  ): Promise<Interview> {
    return apiRequest<Interview>(`/interviews/${encodeURIComponent(interviewId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, responseNote }),
    });
  },
};
