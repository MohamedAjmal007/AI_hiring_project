import type {
  MockInterviewQuestion,
  MockInterviewSubmission,
  QuizAttemptResult,
  QuizCompanyId,
  QuizCompanyMeta,
  QuizQuestionPublic,
  ReadinessBreakdown,
  ResumeAnalysisResult,
  RoadmapTask,
} from '../types/careerPrep';
import { apiRequest } from './client';

export const careerPrepService = {
  async listQuizCompanies(): Promise<QuizCompanyMeta[]> {
    return apiRequest<QuizCompanyMeta[]>('/career-prep/quizzes/companies');
  },

  async startQuiz(companyId: QuizCompanyId): Promise<{
    company: QuizCompanyMeta;
    questions: QuizQuestionPublic[];
  }> {
    return apiRequest<{ company: QuizCompanyMeta; questions: QuizQuestionPublic[] }>(
      `/career-prep/quizzes/${encodeURIComponent(companyId)}/start`,
    );
  },

  async submitQuiz(
    _candidateId: string,
    companyId: QuizCompanyId,
    answers: Record<string, number>,
    autoSubmitted = false,
  ): Promise<QuizAttemptResult> {
    return apiRequest<QuizAttemptResult>(
      `/career-prep/quizzes/${encodeURIComponent(companyId)}/submit`,
      {
        method: 'POST',
        body: JSON.stringify({ answers, autoSubmitted }),
      },
    );
  },

  async listQuizAttempts(_candidateId: string): Promise<QuizAttemptResult[]> {
    return apiRequest<QuizAttemptResult[]>('/career-prep/quizzes/attempts');
  },

  async analyzeResume(
    _candidateId: string,
    input: { targetRole: string; resumeText: string; requiredKeywords: string[] },
  ): Promise<ResumeAnalysisResult> {
    return apiRequest<ResumeAnalysisResult>('/career-prep/resume-analyzer', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async getLatestResumeAnalysis(_candidateId: string): Promise<ResumeAnalysisResult | null> {
    return apiRequest<ResumeAnalysisResult | null>('/career-prep/resume-analyzer/latest');
  },

  async getRoadmap(_candidateId: string): Promise<RoadmapTask[]> {
    return apiRequest<RoadmapTask[]>('/career-prep/roadmap');
  },

  async toggleRoadmapTask(_candidateId: string, taskId: string): Promise<RoadmapTask[]> {
    return apiRequest<RoadmapTask[]>(
      `/career-prep/roadmap/${encodeURIComponent(taskId)}/toggle`,
      { method: 'PATCH' },
    );
  },

  async regenerateRoadmap(
    _candidateId: string,
    missingSkills: string[],
  ): Promise<RoadmapTask[]> {
    return apiRequest<RoadmapTask[]>('/career-prep/roadmap/regenerate', {
      method: 'POST',
      body: JSON.stringify({ missingSkills }),
    });
  },

  async listMockQuestions(): Promise<MockInterviewQuestion[]> {
    return apiRequest<MockInterviewQuestion[]>('/career-prep/mock-interview/questions');
  },

  async submitMockAnswer(
    _candidateId: string,
    questionId: string,
    answer: string,
  ): Promise<MockInterviewSubmission> {
    return apiRequest<MockInterviewSubmission>('/career-prep/mock-interview/submit', {
      method: 'POST',
      body: JSON.stringify({ questionId, answer }),
    });
  },

  async listMockSubmissions(_candidateId: string): Promise<MockInterviewSubmission[]> {
    return apiRequest<MockInterviewSubmission[]>('/career-prep/mock-interview/history');
  },

  async getReadinessBreakdown(_candidateId: string): Promise<ReadinessBreakdown> {
    return apiRequest<ReadinessBreakdown>('/career-prep/progress');
  },
};
