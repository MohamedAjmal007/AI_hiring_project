import type { CandidateProfile, ResumeDocument } from '../types';
import { apiRequest } from './client';

export const candidateService = {
  async getProfile(_userId: string): Promise<CandidateProfile> {
    return apiRequest<CandidateProfile>('/candidates/me/profile');
  },

  async updateProfile(
    _userId: string,
    updates: Partial<Omit<CandidateProfile, 'id' | 'userId' | 'email' | 'updatedAt'>>,
  ): Promise<CandidateProfile> {
    return apiRequest<CandidateProfile>('/candidates/me/profile', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  },

  async listResumes(_candidateId: string): Promise<ResumeDocument[]> {
    return apiRequest<ResumeDocument[]>('/candidates/me/resumes');
  },

  async uploadResume(_candidateId: string, file: File): Promise<ResumeDocument> {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest<ResumeDocument>('/candidates/me/resumes', {
      method: 'POST',
      body: formData,
    });
  },

  async setPrimaryResume(_candidateId: string, resumeId: string): Promise<ResumeDocument[]> {
    return apiRequest<ResumeDocument[]>(
      `/candidates/me/resumes/${encodeURIComponent(resumeId)}/primary`,
      { method: 'PATCH' },
    );
  },

  async deleteResume(_candidateId: string, resumeId: string): Promise<void> {
    return apiRequest<void>(`/candidates/me/resumes/${encodeURIComponent(resumeId)}`, {
      method: 'DELETE',
    });
  },
};
