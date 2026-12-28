import type {
  AiMatchAssessment,
  CandidateProfile,
  ExperienceLevel,
  InterviewStatus,
  Job,
  JobStatus,
  PipelineStage,
  WorkMode,
} from '../types';

export const ADVISORY_AI_DISCLAIMER =
  'AI match scores are advisory only and never auto-reject candidates. Scoring excludes name, gender, age, photo, religion, caste, and address. Human recruiters make every hiring decision.';

export const EXCLUDED_SCORING_ATTRIBUTES =
  'name, gender, age, photo, religion, caste, and address';

export const PIPELINE_STAGES: PipelineStage[] = [
  'Applied',
  'Screening',
  'Interview',
  'Offer',
  'Rejected',
];

export const STAGE_META: Record<
  PipelineStage,
  { label: string; description: string; badgeVariant: 'neutral' | 'primary' | 'warning' | 'success' | 'danger'; dotColor: string }
> = {
  Applied: {
    label: 'Applied',
    description: 'Application submitted and queued for recruiter review',
    badgeVariant: 'neutral',
    dotColor: 'bg-slate-400',
  },
  Screening: {
    label: 'Screening',
    description: 'Recruiter is reviewing experience, skills, and portfolio',
    badgeVariant: 'warning',
    dotColor: 'bg-warning',
  },
  Interview: {
    label: 'Interview',
    description: 'Candidate invited to structured hiring interviews',
    badgeVariant: 'primary',
    dotColor: 'bg-primary',
  },
  Offer: {
    label: 'Offer',
    description: 'Hiring decision approved and offer extended',
    badgeVariant: 'success',
    dotColor: 'bg-success',
  },
  Rejected: {
    label: 'Rejected',
    description: 'Not moving forward for this opening',
    badgeVariant: 'danger',
    dotColor: 'bg-danger',
  },
};

export const JOB_STATUS_META: Record<JobStatus, { label: string; variant: 'success' | 'warning' | 'neutral' }> = {
  open: { label: 'Open', variant: 'success' },
  paused: { label: 'Paused', variant: 'warning' },
  closed: { label: 'Closed', variant: 'neutral' },
};

export const INTERVIEW_STATUS_META: Record<
  InterviewStatus,
  { label: string; variant: 'primary' | 'success' | 'warning' | 'neutral' | 'danger' }
> = {
  scheduled: { label: 'Scheduled', variant: 'primary' },
  confirmed: { label: 'Confirmed', variant: 'success' },
  reschedule_requested: { label: 'Reschedule Requested', variant: 'warning' },
  completed: { label: 'Completed', variant: 'neutral' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
};

export const WORK_MODE_LABEL: Record<WorkMode, string> = {
  remote: 'Remote',
  hybrid: 'Hybrid',
  onsite: 'On-site',
};

export const EXPERIENCE_LABEL: Record<ExperienceLevel, string> = {
  entry: 'Entry Level',
  mid: 'Mid Level',
  senior: 'Senior',
  lead: 'Lead / Staff',
};

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

const DEFAULT_USD_TO_INR_RATE = 84;

export function getUsdToInrRate(): number {
  const raw = Number(import.meta.env.VITE_USD_TO_INR_RATE);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_USD_TO_INR_RATE;
}

export function formatInrExact(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatInrCompact(amount: number): string {
  const rounded = Math.round(amount);
  if (rounded >= 10_000_000) {
    const cr = rounded / 10_000_000;
    return `₹${cr >= 10 ? cr.toFixed(1) : cr.toFixed(2).replace(/\.?0+$/, '')} Cr`;
  }
  if (rounded >= 100_000) {
    const lakhs = rounded / 100_000;
    return `₹${lakhs >= 10 ? lakhs.toFixed(1).replace(/\.0$/, '') : lakhs.toFixed(2).replace(/\.?0+$/, '')} L`;
  }
  return formatInrExact(rounded);
}

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function getDualSalaryRange(
  min: number,
  max: number,
  currency = 'USD',
): {
  primary: string;
  secondary: string;
  secondaryExact: string;
  rateLabel: string;
} {
  const rate = getUsdToInrRate();
  const isInr = currency.toUpperCase() === 'INR';

  if (isInr) {
    const usdMin = min / rate;
    const usdMax = max / rate;
    return {
      primary: `${formatInrCompact(min)} – ${formatInrCompact(max)}`,
      secondary: `≈ ${formatUsd(usdMin)} – ${formatUsd(usdMax)}`,
      secondaryExact: `${formatInrExact(min)} – ${formatInrExact(max)} (≈ ${formatUsd(usdMin)} – ${formatUsd(usdMax)})`,
      rateLabel: `1 USD ≈ ₹${rate}`,
    };
  }

  const inrMin = min * rate;
  const inrMax = max * rate;
  return {
    primary: `${formatUsd(min)} – ${formatUsd(max)}`,
    secondary: `≈ ${formatInrCompact(inrMin)} – ${formatInrCompact(inrMax)}`,
    secondaryExact: `${formatInrExact(inrMin)} – ${formatInrExact(inrMax)}`,
    rateLabel: `1 USD ≈ ₹${rate}`,
  };
}

export function formatSalaryRange(min: number, max: number, currency = 'USD'): string {
  const dual = getDualSalaryRange(min, max, currency);
  return `${dual.primary} (${dual.secondary})`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export function formatRelativeDays(iso: string): string {
  const now = new Date('2026-12-28T10:15:00+05:30').getTime();
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const diffDays = Math.floor((now - then) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return '1 day ago';
  if (diffDays < 30) return `${diffDays} days ago`;
  const months = Math.floor(diffDays / 30);
  return months === 1 ? '1 month ago' : `${months} months ago`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getScoreTone(score: number): {
  label: string;
  variant: 'success' | 'warning' | 'danger';
  barClass: string;
  textClass: string;
} {
  if (score >= 80) {
    return {
      label: 'Strong match',
      variant: 'success',
      barClass: 'bg-success',
      textClass: 'text-success',
    };
  }
  if (score >= 60) {
    return {
      label: 'Moderate match',
      variant: 'warning',
      barClass: 'bg-warning',
      textClass: 'text-warning',
    };
  }
  return {
    label: 'Partial match',
    variant: 'danger',
    barClass: 'bg-danger',
    textClass: 'text-danger',
  };
}

export function computeAdvisoryMatch(
  candidateSkills: string[],
  yearsExperience: number,
  preferredWorkMode: WorkMode,
  job: Job,
): AiMatchAssessment {
  const normalizedCandidate = new Set(candidateSkills.map((s) => s.toLowerCase().trim()));
  const matchedSkills = job.skills.filter((s) => normalizedCandidate.has(s.toLowerCase().trim()));
  const missingSkills = job.skills.filter((s) => !normalizedCandidate.has(s.toLowerCase().trim()));

  const skillRatio = job.skills.length > 0 ? matchedSkills.length / job.skills.length : 0.7;
  const skillScore = Math.round(Math.min(100, Math.max(25, skillRatio * 100)));

  const expTargets: Record<ExperienceLevel, number> = { entry: 1, mid: 3, senior: 5, lead: 8 };
  const targetYears = expTargets[job.experienceLevel];
  const expDiff = yearsExperience - targetYears;
  const expScore =
    expDiff >= 0
      ? Math.min(98, 86 + Math.min(expDiff * 3, 12))
      : Math.max(40, Math.round(85 + expDiff * 12));

  const workModeScore =
    preferredWorkMode === job.workMode
      ? 95
      : job.workMode === 'hybrid' || preferredWorkMode === 'hybrid'
        ? 82
        : 66;

  const overallScore = Math.round(skillScore * 0.55 + expScore * 0.3 + workModeScore * 0.15);
  const tier: AiMatchAssessment['tier'] =
    overallScore >= 80 ? 'strong' : overallScore >= 60 ? 'good' : 'partial';

  return {
    overallScore,
    tier,
    matchedSkills,
    missingSkills,
    summary:
      missingSkills.length === 0
        ? `Candidate matches all ${matchedSkills.length} listed core skills with ${yearsExperience} years of experience.`
        : `Matches ${matchedSkills.length} of ${job.skills.length} listed skills. Consider probing ${missingSkills.slice(0, 2).join(' and ')} during screening.`,
    factors: [
      {
        label: 'Required Skills Overlap',
        score: skillScore,
        weight: 55,
        explanation: `${matchedSkills.length} of ${job.skills.length} core skills found on profile and resume.`,
      },
      {
        label: 'Experience Alignment',
        score: expScore,
        weight: 30,
        explanation: `${yearsExperience} yrs reported vs. ~${targetYears}+ yrs guideline for ${EXPERIENCE_LABEL[job.experienceLevel]}.`,
      },
      {
        label: 'Work Mode Preference',
        score: workModeScore,
        weight: 15,
        explanation: `Candidate prefers ${WORK_MODE_LABEL[preferredWorkMode]}; role is ${WORK_MODE_LABEL[job.workMode]}.`,
      },
    ],
    disclaimer: ADVISORY_AI_DISCLAIMER,
    generatedAt: new Date().toISOString(),
  };
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function calculateProfileCompleteness(profile: CandidateProfile | null, hasResume: boolean): {
  percent: number;
  missing: string[];
} {
  if (!profile) return { percent: 0, missing: ['Complete your profile'] };
  const checks: Array<{ label: string; ok: boolean }> = [
    { label: 'Professional headline', ok: profile.headline.trim().length >= 5 },
    { label: 'Bio summary', ok: profile.summary.trim().length >= 20 },
    { label: 'At least 3 skills', ok: profile.skills.length >= 3 },
    { label: 'Work experience', ok: profile.experience.length > 0 },
    { label: 'Portfolio or LinkedIn link', ok: Boolean(profile.portfolioUrl || profile.linkedinUrl || profile.githubUrl) },
    { label: 'Primary resume uploaded', ok: hasResume },
  ];
  const done = checks.filter((c) => c.ok).length;
  return {
    percent: Math.round((done / checks.length) * 100),
    missing: checks.filter((c) => !c.ok).map((c) => c.label),
  };
}

export function splitLines(value?: string): string[] {
  if (!value) return [];
  return value
    .split('\n')
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);
}

export function extractSkillsFromFileName(fileName: string): string[] {
  const lower = fileName.toLowerCase();
  if (lower.includes('data') || lower.includes('ml')) {
    return ['Python', 'SQL', 'Machine Learning', 'Pandas', 'PyTorch', 'Airflow'];
  }
  if (lower.includes('design') || lower.includes('ux')) {
    return ['Figma', 'Design Systems', 'User Research', 'Prototyping', 'Accessibility'];
  }
  if (lower.includes('backend') || lower.includes('api')) {
    return ['Node.js', 'Python', 'FastAPI', 'PostgreSQL', 'Docker', 'Redis'];
  }
  return ['React', 'TypeScript', 'Tailwind CSS', 'Node.js', 'GraphQL', 'Testing Library'];
}

export function toLocalDateTimeInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const GOOGLE_MEET_NEW_URL = 'https://meet.google.com/new';
export const GOOGLE_MEET_ERROR_MESSAGE =
  'Enter a valid Google Meet link like https://meet.google.com/abc-defg-hij';

const GOOGLE_MEET_REGEX = /^https:\/\/meet\.google\.com\/([a-z]{3}-[a-z]{4}-[a-z]{3})$/i;

/**
 * Normalizes a pasted Google Meet link:
 * - trims outer whitespace
 * - returns null for empty input
 * - prepends https:// if missing
 * - accepts ONLY https://meet.google.com/abc-defg-hij
 */
export function normalizeGoogleMeetLink(raw?: string | null): {
  value: string | null;
  error: string | null;
} {
  if (!raw) return { value: null, error: null };
  let cleaned = raw.trim();
  if (!cleaned) return { value: null, error: null };

  if (/\s/.test(cleaned)) {
    return { value: null, error: GOOGLE_MEET_ERROR_MESSAGE };
  }

  if (/^http:\/\//i.test(cleaned)) {
    cleaned = `https://${cleaned.slice(7)}`;
  } else if (!/^https:\/\//i.test(cleaned)) {
    cleaned = `https://${cleaned}`;
  }

  cleaned = cleaned.replace(/\/+$/, '');
  const match = GOOGLE_MEET_REGEX.exec(cleaned);
  if (!match) {
    return { value: null, error: GOOGLE_MEET_ERROR_MESSAGE };
  }

  return { value: `https://meet.google.com/${match[1].toLowerCase()}`, error: null };
}
