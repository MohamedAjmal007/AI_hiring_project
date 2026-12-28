export type QuizCompanyId = 'tcs' | 'infosys' | 'wipro' | 'zoho';

export type QuizSection = 'Aptitude' | 'Reasoning' | 'Verbal' | 'Technical';

export interface QuizQuestion {
  id: string;
  companyId: QuizCompanyId;
  section: QuizSection;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
}

/** Public shape served to UI during active quiz (answers omitted on server) */
export type QuizQuestionPublic = Omit<QuizQuestion, 'correctIndex' | 'explanation'>;

export interface QuizCompanyMeta {
  id: QuizCompanyId;
  name: string;
  fullName: string;
  description: string;
  durationMinutes: number;
  questionCount: number;
  sections: QuizSection[];
}

export interface QuizQuestionReview {
  questionId: string;
  section: QuizSection;
  topic: string;
  question: string;
  options: string[];
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

export interface QuizAttemptResult {
  id: string;
  candidateId: string;
  companyId: QuizCompanyId;
  companyName: string;
  submittedAt: string;
  autoSubmitted: boolean;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  scorePercent: number;
  sectionScores: Array<{ section: QuizSection; correct: number; total: number; percent: number }>;
  weakTopics: string[];
  review: QuizQuestionReview[];
}

export interface ResumeSectionFeedback {
  section: string;
  status: 'strong' | 'improve' | 'missing';
  score: number;
  feedback: string;
}

export interface ResumeRewriteSuggestion {
  id: string;
  area: string;
  before: string;
  after: string;
  note: string;
}

export interface ResumeAnalysisResult {
  id: string;
  candidateId: string;
  targetRole: string;
  analyzedAt: string;
  overallScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  sectionFeedback: ResumeSectionFeedback[];
  rewrites: ResumeRewriteSuggestion[];
  safetyNotice: string;
}

export interface RoadmapTask {
  id: string;
  week: number;
  skill: string;
  title: string;
  resourceHint: string;
  completed: boolean;
  estimatedHours: number;
}

export interface MockInterviewQuestion {
  id: string;
  category: 'Behavioral' | 'Frontend' | 'Backend' | 'System Design' | 'Problem Solving';
  prompt: string;
  keyPoints: string[];
  sampleStrongAnswer: string;
}

export interface MockInterviewSubmission {
  id: string;
  candidateId: string;
  questionId: string;
  category: MockInterviewQuestion['category'];
  prompt: string;
  answer: string;
  score: number;
  strengths: string[];
  improvements: string[];
  betterAnswer: string;
  submittedAt: string;
}

export interface ReadinessBreakdown {
  overallScore: number;
  quizAvg: number;
  resumeScore: number;
  roadmapPercent: number;
  mockScore: number;
  profilePercent: number;
  formulaLabel: string;
  weeklyTrend: Array<{ week: string; score: number }>;
  quizCount: number;
  mockCount: number;
  completedRoadmapTasks: number;
  totalRoadmapTasks: number;
}
