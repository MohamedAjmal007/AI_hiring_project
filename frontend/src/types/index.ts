export type UserRole = 'candidate' | 'recruiter';

export type JobStatus = 'open' | 'paused' | 'closed';

export type WorkMode = 'remote' | 'hybrid' | 'onsite';

export type EmploymentType = 'full-time' | 'part-time' | 'contract' | 'internship';

export type ExperienceLevel = 'entry' | 'mid' | 'senior' | 'lead';

export type PipelineStage = 'Applied' | 'Screening' | 'Interview' | 'Offer' | 'Rejected';

export type InterviewFormat = 'video' | 'phone' | 'onsite';

export type InterviewStatus = 'scheduled' | 'confirmed' | 'reschedule_requested' | 'completed' | 'cancelled';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  title: string;
  company?: string;
  avatarInitials: string;
  createdAt: string;
}

export interface AuthSession {
  token: string;
  user: User;
  expiresAt: string;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  department: string;
  location: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  salaryMin: number;
  salaryMax: number;
  currency: string;
  summary: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  niceToHave: string[];
  skills: string[];
  status: JobStatus;
  postedBy: string;
  postedAt: string;
  closingDate?: string;
  applicantCount: number;
}

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  period: string;
  summary: string;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  year: string;
}

export interface CandidateProfile {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  headline: string;
  summary: string;
  yearsExperience: number;
  skills: string[];
  preferredWorkMode: WorkMode;
  expectedSalary?: number;
  portfolioUrl?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  experience: ExperienceItem[];
  education: EducationItem[];
  activeResumeId?: string;
  updatedAt: string;
}

export interface ResumeDocument {
  id: string;
  candidateId: string;
  fileName: string;
  fileSizeBytes: number;
  fileType: 'pdf' | 'docx';
  uploadedAt: string;
  isPrimary: boolean;
  parsedSummary: string;
  extractedSkills: string[];
  parseStatus: 'parsed' | 'processing';
}

export interface ScoreFactor {
  label: string;
  score: number; // 0-100
  weight: number; // percentage e.g. 40
  explanation: string;
}

export interface AiMatchAssessment {
  overallScore: number; // 0-100 advisory
  tier: 'strong' | 'good' | 'partial';
  matchedSkills: string[];
  missingSkills: string[];
  summary: string;
  factors: ScoreFactor[];
  disclaimer: string;
  generatedAt: string;
}

export interface StageHistoryEvent {
  id: string;
  stage: PipelineStage;
  timestamp: string;
  actorName: string;
  actorRole: UserRole | 'system';
  note: string;
}

export interface RecruiterNote {
  id: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface Application {
  id: string;
  jobId: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  candidateHeadline: string;
  candidateLocation: string;
  yearsExperience: number;
  resumeId?: string;
  resumeFileName?: string;
  coverNote: string;
  portfolioUrl?: string;
  stage: PipelineStage;
  appliedAt: string;
  updatedAt: string;
  aiMatch: AiMatchAssessment;
  stageHistory: StageHistoryEvent[];
  recruiterNotes: RecruiterNote[];
  decisionNote?: string;
  decidedBy?: string;
  decidedAt?: string;
}

export interface Interview {
  id: string;
  applicationId: string;
  jobId: string;
  jobTitle: string;
  company: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  interviewerName: string;
  interviewerTitle: string;
  scheduledAt: string; // ISO datetime
  durationMinutes: number;
  format: InterviewFormat;
  locationOrLink: string;
  meetingLink?: string | null;
  roundName: string;
  status: InterviewStatus;
  notes?: string;
  candidateResponseNote?: string;
  createdAt: string;
}

export interface DashboardTrendPoint {
  period: string;
  applications: number;
  interviews: number;
  offers: number;
}

export interface FunnelStageMetric {
  stage: PipelineStage;
  count: number;
  conversionRate: number;
}

export interface ScoreDistributionBucket {
  range: string;
  count: number;
}

export interface SkillDemandMetric {
  skill: string;
  demandCount: number;
  matchedCount: number;
}

export interface JobPerformanceMetric {
  jobId: string;
  title: string;
  department: string;
  status: JobStatus;
  applicants: number;
  shortlisted: number;
  interviews: number;
  avgMatchScore: number;
  daysOpen: number;
}

export interface AnalyticsOverview {
  totalOpenJobs: number;
  totalApplicants: number;
  avgTimeToHireDays: number;
  interviewsThisWeek: number;
  offerAcceptanceRate: number;
  avgMatchScore: number;
  trend: DashboardTrendPoint[];
  funnel: FunnelStageMetric[];
  scoreDistribution: ScoreDistributionBucket[];
  topSkills: SkillDemandMetric[];
  jobPerformance: JobPerformanceMetric[];
}

export interface JobFilters {
  query?: string;
  location?: string;
  workMode?: WorkMode | 'all';
  employmentType?: EmploymentType | 'all';
  experienceLevel?: ExperienceLevel | 'all';
  department?: string;
  minSalary?: number;
  sort?: 'newest' | 'salary_desc' | 'salary_asc' | 'applicants_desc';
  includeClosed?: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  company?: string;
  title?: string;
}

export interface CreateJobPayload {
  title: string;
  company: string;
  department: string;
  location: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  salaryMin: number;
  salaryMax: number;
  currency: string;
  summary: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  niceToHave: string[];
  skills: string[];
  status: JobStatus;
  closingDate?: string;
}

export interface CreateApplicationPayload {
  jobId: string;
  resumeId?: string;
  resumeFileName?: string;
  coverNote: string;
  portfolioUrl?: string;
}

export interface CreateInterviewPayload {
  applicationId: string;
  interviewerName: string;
  interviewerTitle: string;
  scheduledAt: string;
  durationMinutes: number;
  format: InterviewFormat;
  locationOrLink?: string;
  meetingLink?: string | null;
  roundName: string;
  notes?: string;
}

export interface ApiError {
  code: string;
  message: string;
  status: number;
}
