import type { MockInterviewQuestion } from '../types/careerPrep';

export const MOCK_INTERVIEW_QUESTIONS: MockInterviewQuestion[] = [
  {
    id: 'mq-1',
    category: 'Behavioral',
    prompt: 'Tell me about a time you resolved a technical disagreement with a teammate or designer without slowing down delivery.',
    keyPoints: ['situation', 'listen', 'data', 'trade-off', 'outcome', 'team'],
    sampleStrongAnswer:
      'In a dashboard redesign, our designer wanted a multi-panel drawer while I was concerned about mobile layout complexity. I sketched a quick prototype comparing both options and tested keyboard navigation with two teammates. We agreed on a progressive disclosure modal for mobile while keeping the side panel on desktop, hitting our sprint deadline and improving mobile task completion by 18%.',
  },
  {
    id: 'mq-2',
    category: 'Frontend',
    prompt: 'How do you approach accessibility and state handling when building a complex search-and-filter interface in React?',
    keyPoints: ['aria', 'keyboard', 'label', 'debounce', 'loading', 'error', 'empty'],
    sampleStrongAnswer:
      'I start with semantic HTML controls, explicit labels, and predictable focus states. For state, I debounce keyword inputs so API calls stay calm, persist key filters in URL parameters for shareability, and always render distinct loading skeletons, clear empty-state recovery actions, and accessible error alerts (`role="alert"`).',
  },
  {
    id: 'mq-3',
    category: 'Backend',
    prompt: 'How would you design a safe resume upload endpoint supporting PDF and DOCX files up to 5 MB?',
    keyPoints: ['size', 'type', 'mime', 'validate', 'storage', 'auth', 'sanitize'],
    sampleStrongAnswer:
      'I authenticate the caller and check role ownership first. I validate both file extension and magic bytes/MIME type, enforce a strict 5 MB payload cap before buffering fully in memory, generate a random server-side filename instead of trusting the user filename, store it outside the public web root, and extract text in a sandboxed parser treating the content strictly as untrusted data.',
  },
  {
    id: 'mq-4',
    category: 'System Design',
    prompt: 'How would you prevent race conditions when two recruiters move the same candidate card on a Kanban pipeline at the same time?',
    keyPoints: ['transaction', 'version', 'optimistic', 'lock', 'conflict', 'audit', 'idempotent'],
    sampleStrongAnswer:
      'I would include a version number or `updated_at` token on the application row and require it in the `PATCH` payload (optimistic concurrency control). The database update checks `WHERE id = :id AND version = :expected`. If zero rows match, the API returns `409 Conflict` with the latest state so the second recruiter sees the update cleanly instead of silently overwriting history. Every change is also written to an append-only stage history table.',
  },
  {
    id: 'mq-5',
    category: 'Problem Solving',
    prompt: 'A production page suddenly feels sluggish after adding a chart and filter table. Walk through how you diagnose and fix it.',
    keyPoints: ['measure', 'profile', 'network', 'render', 'memo', 'paginate', 'verify'],
    sampleStrongAnswer:
      'I measure before changing code: checking DevTools Performance and Network panels to see if latency comes from slow API payloads, excessive re-renders, or large DOM size. Once isolated, I fix the root cause—such as server-side pagination, memoizing derived chart datasets, lazy-loading heavy chart libraries, or indexing slow queries—and re-measure to confirm the improvement.',
  },
];
