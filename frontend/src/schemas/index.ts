import { z } from 'zod';
import { GOOGLE_MEET_ERROR_MESSAGE, normalizeGoogleMeetLink } from '../utils';

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required.').email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    role: z.enum(['candidate', 'recruiter']),
    name: z.string().trim().min(2, 'Full name must be at least 2 characters.'),
    email: z.string().trim().min(1, 'Email is required.').email('Enter a valid email address.'),
    company: z.string().trim().optional(),
    title: z.string().trim().min(2, 'Please provide your current role or job title.'),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })
  .refine(
    (data) => data.role !== 'recruiter' || Boolean(data.company && data.company.length >= 2),
    {
      message: 'Company name is required for recruiter accounts.',
      path: ['company'],
    },
  );

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const jobFormSchema = z
  .object({
    title: z.string().trim().min(3, 'Job title must be at least 3 characters.'),
    company: z.string().trim().min(2, 'Company name is required.'),
    department: z.string().trim().min(2, 'Department is required.'),
    location: z.string().trim().min(2, 'Location is required.'),
    workMode: z.enum(['remote', 'hybrid', 'onsite']),
    employmentType: z.enum(['full-time', 'part-time', 'contract', 'internship']),
    experienceLevel: z.enum(['entry', 'mid', 'senior', 'lead']),
    salaryMin: z.number({ message: 'Enter a valid minimum salary.' }).min(10000, 'Minimum salary must be at least 10,000.'),
    salaryMax: z.number({ message: 'Enter a valid maximum salary.' }).min(10000, 'Maximum salary must be at least 10,000.'),
    currency: z.string(),
    summary: z.string().trim().min(20, 'Summary should be at least 20 characters.').max(260, 'Keep summary under 260 characters.'),
    description: z.string().trim().min(40, 'Full description must be at least 40 characters.'),
    responsibilitiesText: z.string().trim().min(10, 'Add at least one responsibility (one per line).'),
    requirementsText: z.string().trim().min(10, 'Add at least one requirement (one per line).'),
    niceToHaveText: z.string().trim().optional(),
    skills: z.array(z.string().trim().min(1)).min(2, 'Add at least 2 required skills.'),
    status: z.enum(['open', 'paused', 'closed']),
    closingDate: z.string().optional(),
  })
  .refine((data) => data.salaryMax >= data.salaryMin, {
    message: 'Maximum salary must be greater than or equal to minimum salary.',
    path: ['salaryMax'],
  });

export type JobFormValues = z.infer<typeof jobFormSchema>;

export const candidateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required.'),
  phone: z.string().trim().min(7, 'Enter a valid phone number.'),
  location: z.string().trim().min(2, 'Location is required.'),
  headline: z.string().trim().min(5, 'Add a concise professional headline.').max(120, 'Keep headline under 120 characters.'),
  summary: z.string().trim().min(20, 'Tell recruiters about yourself (at least 20 characters).').max(800, 'Keep summary under 800 characters.'),
  yearsExperience: z.number({ message: 'Enter years of experience.' }).min(0, 'Cannot be negative.').max(50, 'Enter a realistic number of years.'),
  preferredWorkMode: z.enum(['remote', 'hybrid', 'onsite']),
  expectedSalary: z.number().min(0).optional(),
  portfolioUrl: z.string().trim().url('Enter a valid URL starting with https://').or(z.literal('')).optional(),
  linkedinUrl: z.string().trim().url('Enter a valid URL starting with https://').or(z.literal('')).optional(),
  githubUrl: z.string().trim().url('Enter a valid URL starting with https://').or(z.literal('')).optional(),
  skills: z.array(z.string().trim().min(1)).min(1, 'Add at least one skill.'),
});

export type CandidateProfileFormValues = z.infer<typeof candidateProfileSchema>;

export const applicationSchema = z.object({
  resumeId: z.string().min(1, 'Please select a resume before applying.'),
  coverNote: z.string().trim().min(30, 'Write a brief cover note (at least 30 characters).').max(2000, 'Keep cover note under 2,000 characters.'),
  portfolioUrl: z.string().trim().url('Enter a valid URL starting with https://').or(z.literal('')).optional(),
});

export type ApplicationFormValues = z.infer<typeof applicationSchema>;

export const interviewSchema = z.object({
  applicationId: z.string().min(1, 'Select a candidate application.'),
  roundName: z.string().trim().min(2, 'Interview round name is required.'),
  interviewerName: z.string().trim().min(2, 'Interviewer name is required.'),
  interviewerTitle: z.string().trim().min(2, 'Interviewer title is required.'),
  scheduledAt: z.string().min(1, 'Select a date and time.'),
  durationMinutes: z.number({ message: 'Enter duration in minutes.' }).min(15, 'Minimum 15 minutes.').max(180, 'Maximum 180 minutes.'),
  format: z.enum(['video', 'phone', 'onsite']),
  locationOrLink: z.string().trim().max(300).optional(),
  meetingLink: z
    .string()
    .optional()
    .refine((val) => !normalizeGoogleMeetLink(val).error, {
      message: GOOGLE_MEET_ERROR_MESSAGE,
    }),
  notes: z.string().trim().max(1000, 'Keep notes under 1,000 characters.').optional(),
});

export type InterviewFormValues = z.infer<typeof interviewSchema>;
