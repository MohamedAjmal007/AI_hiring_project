import type { CandidateProfile } from '../types';

export function generateIdSafe(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function calculateProfileCompleteness(
  profile: CandidateProfile | null,
  hasResume: boolean,
): number {
  if (!profile) return 0;
  const checks = [
    profile.headline.trim().length >= 5,
    profile.summary.trim().length >= 20,
    profile.skills.length >= 3,
    profile.experience.length > 0,
    Boolean(profile.portfolioUrl || profile.linkedinUrl || profile.githubUrl),
    hasResume,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}
