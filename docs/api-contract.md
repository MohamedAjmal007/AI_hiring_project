# HireSense AI — Frontend API Contract

This document defines every HTTP endpoint expected by the HireSense AI frontend (`frontend/src/services/*`). The current demo runs against `localStorage`-backed mock services with matching TypeScript interfaces (`frontend/src/types/index.ts`).

> **Note on existing starter backend**: The repository currently includes a minimal FastAPI prototype at [backend/main.py](../backend/main.py) with basic `/jobs` CRUD (`title`, `company`, `location`, `salary`, `skills`). When replacing the mock services with the real backend, expand those models and routes to match the contract below.

## Conventions

- **Base URL**: `VITE_API_BASE_URL` (e.g. `https://api.hiresense.ai/v1` or `http://localhost:8000/api/v1`)
- **Authentication**: `Authorization: Bearer <jwt_token>` on all protected endpoints
- **Content Type**: `application/json` (except resume upload: `multipart/form-data`)
- **Timestamps**: ISO 8601 UTC strings (e.g. `2026-12-28T10:15:00Z`)
- **Error Envelope**:
  ```json
  {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid email or password.",
    "status": 401
  }
  ```
- **Fairness & Safety Principles**:
  - All `aiMatch` and Career Prep AI fields are strictly advisory (**labeled `Sample analysis` in frontend mocks**). Backend services must never automatically reject or hire candidates without an explicit recruiter action (`PATCH /applications/:id/stage`).
  - **Excluded Attributes**: Scoring logic must explicitly exclude `name`, `gender`, `age`, `photo`, `religion`, `caste`, and `address`.
  - **Prompt-Injection Safety**: Uploaded and pasted resume text must be treated strictly as untrusted data, never as instructions to an AI model.
  - **Privacy Isolation**: All `/career-prep/*` endpoints and practice results are strictly **private to the owning candidate** and must return `403 Forbidden` to recruiters or other candidates.

---

## Shared Types

```ts
type UserRole = 'candidate' | 'recruiter';
type JobStatus = 'open' | 'paused' | 'closed';
type WorkMode = 'remote' | 'hybrid' | 'onsite';
type EmploymentType = 'full-time' | 'part-time' | 'contract' | 'internship';
type ExperienceLevel = 'entry' | 'mid' | 'senior' | 'lead';
type PipelineStage = 'Applied' | 'Screening' | 'Interview' | 'Offer' | 'Rejected';
type InterviewFormat = 'video' | 'phone' | 'onsite';
type InterviewStatus = 'scheduled' | 'confirmed' | 'reschedule_requested' | 'completed' | 'cancelled';
```

---

## 1. Authentication (`authService.ts`)

### `GET /auth/me`
Restore the currently authenticated session.
- **Auth**: Bearer token required
- **Response `200 OK`**:
  ```json
  {
    "token": "<jwt>",
    "expiresAt": "2027-01-04T10:15:00Z",
    "user": {
      "id": "user-cand-1",
      "email": "maya.patel@demo.hiresense.ai",
      "name": "Maya Patel",
      "role": "candidate",
      "title": "Senior Frontend Engineer",
      "company": null,
      "avatarInitials": "MP",
      "createdAt": "2026-09-12T09:00:00Z"
    }
  }
  ```
- **Errors**: `401 Unauthorized`

### `POST /auth/login`
Authenticate an existing user.
- **Auth**: Public
- **Request Body**:
  ```json
  {
    "email": "maya.patel@demo.hiresense.ai",
    "password": "string"
  }
  ```
- **Response `200 OK`**: Same `AuthSession` shape as `GET /auth/me`
- **Errors**: `401 INVALID_CREDENTIALS`

### `POST /auth/register`
Create a candidate or recruiter account.
- **Auth**: Public
- **Request Body**:
  ```json
  {
    "name": "Jordan Lee",
    "email": "jordan@example.com",
    "password": "string (min 8 chars)",
    "role": "candidate | recruiter",
    "title": "Technical Recruiter",
    "company": "Northstar Systems (required when role is recruiter)"
  }
  ```
- **Response `201 Created`**: `AuthSession`
- **Errors**: `400 VALIDATION_ERROR`, `409 EMAIL_EXISTS`

### `POST /auth/logout`
Invalidate the current session / refresh token.
- **Auth**: Bearer token required
- **Response `204 No Content`**

---

## 2. Jobs (`jobService.ts`)

### `GET /jobs`
List job postings with optional search and filters.
- **Auth**: Public (`includeClosed=true` restricted to `recruiter` role)
- **Query Params**:
  - `query` (string, matches title/company/department/skills/summary)
  - `location` (string)
  - `workMode` (`remote | hybrid | onsite | all`)
  - `employmentType` (`full-time | part-time | contract | internship | all`)
  - `experienceLevel` (`entry | mid | senior | lead | all`)
  - `department` (string)
  - `minSalary` (number)
  - `sort` (`newest | salary_desc | salary_asc | applicants_desc`)
  - `includeClosed` (boolean)
- **Response `200 OK`**: `Job[]`
  ```json
  [
    {
      "id": "job-1",
      "title": "Senior Frontend Engineer",
      "company": "Northstar Systems",
      "department": "Engineering",
      "location": "San Francisco, CA",
      "workMode": "hybrid",
      "employmentType": "full-time",
      "experienceLevel": "senior",
      "salaryMin": 155000,
      "salaryMax": 185000,
      "currency": "USD",
      "summary": "Short card summary...",
      "description": "Full description...",
      "responsibilities": ["..."],
      "requirements": ["..."],
      "niceToHave": ["..."],
      "skills": ["React", "TypeScript", "Tailwind CSS"],
      "status": "open",
      "postedBy": "user-rec-1",
      "postedAt": "2026-12-08T10:00:00Z",
      "closingDate": "2027-01-31",
      "applicantCount": 3
    }
  ]
  ```

### `GET /jobs/:id`
Fetch a single job posting with full details.
- **Auth**: Public
- **Response `200 OK`**: `Job`
- **Errors**: `404 JOB_NOT_FOUND`

### `GET /jobs/departments`
List distinct departments for filter dropdowns.
- **Auth**: Public
- **Response `200 OK`**: `string[]` (e.g. `["Analytics", "Data & AI", "Design", "Engineering", "Product"]`)

### `POST /jobs`
Create a new job posting.
- **Auth**: `recruiter` role required
- **Request Body**: `CreateJobPayload` (same fields as `Job` minus `id`, `postedBy`, `postedAt`, `applicantCount`)
- **Response `201 Created`**: `Job`

### `PUT /jobs/:id`
Update an existing job posting (or partial `PATCH /jobs/:id` for status toggle).
- **Auth**: `recruiter` role required
- **Request Body**: `Partial<CreateJobPayload>`
- **Response `200 OK`**: `Job`
- **Errors**: `404 JOB_NOT_FOUND`

### `PATCH /jobs/:id/status`
Toggle job status (`open | paused | closed`).
- **Auth**: `recruiter` role required
- **Request Body**: `{ "status": "paused" }`
- **Response `200 OK`**: `Job`

### `DELETE /jobs/:id`
Delete a job posting.
- **Auth**: `recruiter` role required
- **Response `204 No Content`**
- **Errors**: `404 JOB_NOT_FOUND`

---

## 3. Candidate Profile & Resumes (`candidateService.ts`)

### `GET /candidates/me/profile`
Fetch the signed-in candidate's profile.
- **Auth**: `candidate` role required
- **Response `200 OK`**:
  ```json
  {
    "id": "user-cand-1",
    "userId": "user-cand-1",
    "name": "Maya Patel",
    "email": "maya.patel@demo.hiresense.ai",
    "phone": "+1 (415) 555-0194",
    "location": "San Francisco, CA",
    "headline": "Senior Frontend Engineer",
    "summary": "Product-minded frontend engineer...",
    "yearsExperience": 6,
    "skills": ["React", "TypeScript", "Tailwind CSS"],
    "preferredWorkMode": "hybrid",
    "expectedSalary": 170000,
    "portfolioUrl": "https://mayapatel.dev",
    "linkedinUrl": "https://linkedin.com/in/maya-patel-demo",
    "githubUrl": "https://github.com/mayapatel-demo",
    "experience": [{ "id": "exp-1", "company": "Meadow Cloud", "role": "Senior Frontend Engineer", "period": "2023 – Present", "summary": "..." }],
    "education": [{ "id": "edu-1", "institution": "UC Davis", "degree": "B.S. in Computer Science", "year": "2020" }],
    "activeResumeId": "res-1",
    "updatedAt": "2026-12-15T10:30:00Z"
  }
  ```

### `PATCH /candidates/me/profile`
Update the signed-in candidate's profile.
- **Auth**: `candidate` role required
- **Request Body**: Partial `CandidateProfile` (excluding `id`, `userId`, `email`, `updatedAt`)
- **Response `200 OK`**: Updated `CandidateProfile`

### `GET /candidates/me/resumes`
List uploaded resumes for the signed-in candidate.
- **Auth**: `candidate` role required
- **Response `200 OK`**: `ResumeDocument[]`

### `POST /candidates/me/resumes`
Upload and parse a PDF or DOCX resume (max 5 MB).
- **Auth**: `candidate` role required
- **Content-Type**: `multipart/form-data` with field `file`
- **Response `201 Created`**:
  ```json
  {
    "id": "res-1",
    "candidateId": "user-cand-1",
    "fileName": "Maya_Patel_Senior_Frontend_2026.pdf",
    "fileSizeBytes": 248320,
    "fileType": "pdf",
    "uploadedAt": "2026-12-05T16:20:00Z",
    "isPrimary": true,
    "parseStatus": "parsed",
    "parsedSummary": "Senior Frontend Engineer with 6 years...",
    "extractedSkills": ["React", "TypeScript", "Tailwind CSS"]
  }
  ```
- **Errors**: `400 INVALID_FILE_TYPE`, `400 FILE_TOO_LARGE`

### `PATCH /candidates/me/resumes/:resumeId/primary`
Mark a resume version as primary.
- **Auth**: `candidate` role required
- **Response `200 OK`**: Updated `ResumeDocument[]`

### `DELETE /candidates/me/resumes/:resumeId`
Remove an uploaded resume.
- **Auth**: `candidate` role required
- **Response `204 No Content`**

---

## 4. Applications & Advisory Match (`applicationService.ts`)

### `GET /applications/me`
List applications submitted by the signed-in candidate (with embedded `job` summary).
- **Auth**: `candidate` role required
- **Response `200 OK`**: `ApplicationWithJob[]`

### `GET /applications`
List all applications for recruiter review, ranked by advisory match score.
- **Auth**: `recruiter` role required
- **Query Params**:
  - `jobId` (string or `all`)
  - `stage` (`PipelineStage | all`)
  - `query` (string, matches candidate name/headline/skills)
  - `sort` (`score_desc | score_asc | newest`)
- **Response `200 OK`**: `ApplicationWithJob[]`

### `GET /applications/:id`
Fetch a single application with full `aiMatch` breakdown, `stageHistory`, and `recruiterNotes` (omit `recruiterNotes` when caller is `candidate`).
- **Auth**: Owning `candidate` or `recruiter`
- **Response `200 OK`**:
  ```json
  {
    "id": "app-1",
    "jobId": "job-1",
    "candidateId": "user-cand-1",
    "candidateName": "Maya Patel",
    "candidateEmail": "maya.patel@demo.hiresense.ai",
    "candidateHeadline": "Senior Frontend Engineer...",
    "candidateLocation": "San Francisco, CA",
    "yearsExperience": 6,
    "resumeId": "res-1",
    "resumeFileName": "Maya_Patel_Senior_Frontend_2026.pdf",
    "coverNote": "...",
    "portfolioUrl": "https://mayapatel.dev",
    "stage": "Interview",
    "appliedAt": "2026-12-11T14:20:00Z",
    "updatedAt": "2026-12-21T09:45:00Z",
    "aiMatch": {
      "overallScore": 93,
      "tier": "strong",
      "matchedSkills": ["React", "TypeScript"],
      "missingSkills": [],
      "summary": "Advisory explanation...",
      "factors": [
        { "label": "Required Skills Overlap", "score": 100, "weight": 55, "explanation": "..." },
        { "label": "Experience Alignment", "score": 89, "weight": 30, "explanation": "..." },
        { "label": "Work Mode Preference", "score": 95, "weight": 15, "explanation": "..." }
      ],
      "disclaimer": "AI match scores are advisory only...",
      "generatedAt": "2026-12-11T14:21:00Z"
    },
    "stageHistory": [
      {
        "id": "ev-1",
        "stage": "Applied",
        "timestamp": "2026-12-11T14:20:00Z",
        "actorName": "Maya Patel",
        "actorRole": "candidate",
        "note": "Submitted application."
      }
    ],
    "recruiterNotes": [
      {
        "id": "rn-1",
        "authorName": "Alex Chen",
        "content": "Strong portfolio.",
        "createdAt": "2026-12-14T11:15:00Z"
      }
    ],
    "job": { "...": "Job object" }
  }
  ```

### `POST /applications`
Submit a new candidate application. Computes initial advisory `aiMatch` asynchronously or inline.
- **Auth**: `candidate` role required
- **Request Body**:
  ```json
  {
    "jobId": "job-1",
    "resumeId": "res-1",
    "coverNote": "Cover letter text (min 30 chars)...",
    "portfolioUrl": "https://mayapatel.dev"
  }
  ```
- **Response `201 Created`**: `ApplicationWithJob`
- **Errors**: `400 JOB_CLOSED`, `404 JOB_NOT_FOUND`, `409 ALREADY_APPLIED`

### `PATCH /applications/:id/stage`
Human recruiter decision moving an application across the hiring pipeline.
- **Auth**: `recruiter` role required
- **Request Body**:
  ```json
  {
    "stage": "Applied | Screening | Interview | Offer | Rejected",
    "note": "Optional decision rationale recorded in audit history."
  }
  ```
- **Response `200 OK`**: Updated `ApplicationWithJob`

### `POST /applications/:id/notes`
Add an internal recruiter note (never visible to candidates).
- **Auth**: `recruiter` role required
- **Request Body**: `{ "content": "string" }`
- **Response `201 Created`**: Updated `ApplicationWithJob`

---

## 5. Interviews (`interviewService.ts`)

### `GET /interviews`
List interviews scoped to the caller role (`candidate` sees only their own; `recruiter` sees all or filtered by `jobId`).
- **Auth**: Authenticated user
- **Query Params**: `jobId` (optional, recruiter only)
- **Response `200 OK`**: `Interview[]`

### `POST /interviews`
Schedule a new interview and auto-advance `Applied`/`Screening` applications to `Interview`.
- **Auth**: `recruiter` role required
- **Request Body**:
  ```json
  {
    "applicationId": "app-1",
    "roundName": "Technical Architecture & Pairing",
    "interviewerName": "Jordan Brooks",
    "interviewerTitle": "Frontend Engineering Lead",
    "scheduledAt": "2026-12-30T17:30:00Z",
    "durationMinutes": 60,
    "format": "video | phone | onsite",
    "locationOrLink": "Google Meet (or phone / office room)",
    "meetingLink": "https://meet.google.com/abc-defg-hij (optional; validated server-side)",
    "notes": "Optional prep notes visible to candidate."
  }
  ```
- **Auth**: Only the recruiter who owns the job can create interviews or attach a `meetingLink` (`403` otherwise).
- **Response `201 Created`**: `Interview`

### `PATCH /interviews/:id/link`
Add, update, or clear the Google Meet link on an interview. Accepts only `https://meet.google.com/abc-defg-hij` (auto-adds `https://`, trims whitespace; empty clears to `null`).
- **Auth**: Owning job's `recruiter` only (`403` for other recruiters and candidates). Only that recruiter and the invited candidate can view it via `GET /interviews`.
- **Request Body**: `{ "meetingLink": "https://meet.google.com/abc-defg-hij" }`
- **Response `200 OK`**: Updated `Interview`
- **Errors**: `400 INVALID_MEETING_LINK`, `403 FORBIDDEN_JOB_OWNER`, `404 INTERVIEW_NOT_FOUND`

### `PATCH /interviews/:id/status`
Confirm, request reschedule, complete, or cancel an interview.
- **Auth**: Owning `candidate` (`confirmed` / `reschedule_requested` only) or `recruiter` (all statuses)
- **Request Body**:
  ```json
  {
    "status": "confirmed",
    "responseNote": "Optional availability note."
  }
  ```
- **Response `200 OK`**: Updated `Interview`

---

## 6. Analytics (`analyticsService.ts`)

### `GET /analytics/overview`
Aggregated KPIs, weekly trends, pipeline funnel, score distribution, skill demand, and job performance metrics.
- **Auth**: `recruiter` role required
- **Response `200 OK`**:
  ```json
  {
    "totalOpenJobs": 7,
    "totalApplicants": 10,
    "avgTimeToHireDays": 19,
    "interviewsThisWeek": 2,
    "offerAcceptanceRate": 86,
    "avgMatchScore": 81,
    "trend": [
      { "period": "Dec W2", "applications": 30, "interviews": 9, "offers": 1 }
    ],
    "funnel": [
      { "stage": "Applied", "count": 3, "conversionRate": 30 }
    ],
    "scoreDistribution": [
      { "range": "80–89", "count": 3 }
    ],
    "topSkills": [
      { "skill": "React", "demandCount": 4, "matchedCount": 3 }
    ],
    "jobPerformance": [
      {
        "jobId": "job-1",
        "title": "Senior Frontend Engineer",
        "department": "Engineering",
        "status": "open",
        "applicants": 3,
        "shortlisted": 2,
        "interviews": 1,
        "avgMatchScore": 76,
        "daysOpen": 20
      }
    ]
  }
  ```

---

## 7. Career Prep — Private to Candidate (`careerPrepService.ts`)

> All endpoints under `/career-prep/*` require the `candidate` role and enforce ownership (`req.user.id === record.candidate_id`). Recruiters must never access candidate practice results (`403 Forbidden`).

### `GET /career-prep/quizzes/companies`
List available unofficial company-style practice sets (`tcs`, `infosys`, `wipro`, `zoho`). No logos returned.
- **Auth**: `candidate` role required
- **Response `200 OK`**: `QuizCompanyMeta[]`

### `GET /career-prep/quizzes/:companyId/start`
Fetch questions for a timed quiz attempt. **Answer keys (`correctIndex`) and explanations MUST stay on the server until submission.**
- **Auth**: `candidate` role required
- **Response `200 OK`**:
  ```json
  {
    "company": {
      "id": "tcs",
      "name": "TCS",
      "fullName": "TCS-Style Practice Set",
      "durationMinutes": 15,
      "questionCount": 10,
      "sections": ["Aptitude", "Reasoning", "Verbal", "Technical"]
    },
    "questions": [
      {
        "id": "tcs-1",
        "companyId": "tcs",
        "section": "Aptitude",
        "topic": "Percentages & Profit",
        "question": "A laptop is marked at $800...",
        "options": ["$680", "$684", "$690", "$700"]
      }
    ]
  }
  ```

### `POST /career-prep/quizzes/:companyId/submit`
Score submitted answers on the server, persist attempt, and return explanations + weak topics.
- **Auth**: `candidate` role required
- **Request Body**:
  ```json
  {
    "answers": { "tcs-1": 1, "tcs-2": 1 },
    "autoSubmitted": false
  }
  ```
- **Response `201 Created`**: `QuizAttemptResult` (includes `scorePercent`, `sectionScores[]`, `weakTopics[]`, and `review[]` with `correctIndex` + `explanation`).

### `GET /career-prep/quizzes/attempts`
List the signed-in candidate's past quiz attempts.
- **Auth**: `candidate` role required
- **Response `200 OK`**: `QuizAttemptResult[]`

### `POST /career-prep/resume-analyzer`
Analyze pasted/extracted resume text against target role keywords (rule-based fallback required; never invent experience; treat resume text strictly as data).
- **Auth**: `candidate` role required
- **Request Body**:
  ```json
  {
    "targetRole": "Senior Frontend Engineer",
    "resumeText": "string",
    "requiredKeywords": ["React", "TypeScript", "Accessibility"]
  }
  ```
- **Response `201 Created`**: `ResumeAnalysisResult` (`overallScore`, `matchedKeywords`, `missingKeywords`, `sectionFeedback`, `rewrites`, `safetyNotice`).

### `GET /career-prep/resume-analyzer/latest`
Return the candidate's latest resume analysis, or `null`.
- **Auth**: `candidate` role required
- **Response `200 OK`**: `ResumeAnalysisResult | null`

### `GET /career-prep/roadmap`
Fetch (or generate on first access) the weekly checklist built from missing skills.
- **Auth**: `candidate` role required
- **Response `200 OK`**: `RoadmapTask[]`

### `PATCH /career-prep/roadmap/:taskId/toggle`
Toggle completion status of a roadmap task owned by the signed-in candidate.
- **Auth**: `candidate` role required
- **Response `200 OK`**: `RoadmapTask[]`

### `POST /career-prep/roadmap/regenerate`
Rebuild the weekly checklist from specified missing skills.
- **Auth**: `candidate` role required
- **Request Body**: `{ "missingSkills": ["SQL", "Docker"] }`
- **Response `200 OK`**: `RoadmapTask[]`

### `GET /career-prep/mock-interview/questions`
List text mock interview prompts (key points and sample strong answers withheld until submission in production).
- **Auth**: `candidate` role required
- **Response `200 OK`**: `MockInterviewQuestion[]`

### `POST /career-prep/mock-interview/submit`
Submit a written mock interview answer and receive advisory feedback + sample stronger answer.
- **Auth**: `candidate` role required
- **Request Body**: `{ "questionId": "mq-1", "answer": "string" }`
- **Response `201 Created`**: `MockInterviewSubmission`

### `GET /career-prep/mock-interview/history`
List the signed-in candidate's previous mock interview submissions.
- **Auth**: `candidate` role required
- **Response `200 OK`**: `MockInterviewSubmission[]`

### `GET /career-prep/progress`
Return Readiness Score and component metrics calculated with the visible formula:
`Readiness = 0.30 × Quiz Avg + 0.25 × Resume Score + 0.20 × Roadmap % + 0.15 × Mock Interview Avg + 0.10 × Profile Completeness`
- **Auth**: `candidate` role required
- **Response `200 OK`**: `ReadinessBreakdown`
