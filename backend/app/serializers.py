from datetime import datetime, timezone
from typing import Any

from app.models import (
    Application,
    CandidateProfile,
    Interview,
    Job,
    MockInterviewQuestion,
    MockInterviewSubmission,
    QuizAttempt,
    QuizQuestion,
    Resume,
    ResumeAnalysis,
    RoadmapTask,
    User,
)


def _iso(dt: datetime | None) -> str:
    if dt is None:
        return ""
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.isoformat()


def serialize_user(user: User) -> dict[str, Any]:
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "role": user.role,
        "title": user.title,
        "company": user.company,
        "avatarInitials": user.avatar_initials,
        "createdAt": _iso(user.created_at),
    }


def serialize_job(job: Job, applicant_count: int = 0) -> dict[str, Any]:
    return {
        "id": job.id,
        "title": job.title,
        "company": job.company,
        "department": job.department,
        "location": job.location,
        "workMode": job.work_mode,
        "employmentType": job.employment_type,
        "experienceLevel": job.experience_level,
        "salaryMin": job.salary_min,
        "salaryMax": job.salary_max,
        "currency": job.currency,
        "summary": job.summary,
        "description": job.description,
        "responsibilities": job.responsibilities or [],
        "requirements": job.requirements or [],
        "niceToHave": job.nice_to_have or [],
        "skills": job.skills or [],
        "status": job.status,
        "postedBy": job.posted_by,
        "postedAt": _iso(job.posted_at),
        "closingDate": job.closing_date,
        "applicantCount": applicant_count,
    }


def serialize_profile(profile: CandidateProfile, user: User) -> dict[str, Any]:
    return {
        "id": user.id,
        "userId": user.id,
        "name": user.name,
        "email": user.email,
        "phone": profile.phone,
        "location": profile.location,
        "headline": profile.headline,
        "summary": profile.summary,
        "yearsExperience": profile.years_experience,
        "skills": profile.skills or [],
        "preferredWorkMode": profile.preferred_work_mode,
        "expectedSalary": profile.expected_salary,
        "portfolioUrl": profile.portfolio_url or "",
        "linkedinUrl": profile.linkedin_url or "",
        "githubUrl": profile.github_url or "",
        "experience": profile.experience or [],
        "education": profile.education or [],
        "activeResumeId": profile.active_resume_id,
        "updatedAt": _iso(profile.updated_at),
    }


def serialize_resume(resume: Resume) -> dict[str, Any]:
    return {
        "id": resume.id,
        "candidateId": resume.candidate_id,
        "fileName": resume.original_file_name,
        "fileSizeBytes": resume.file_size_bytes,
        "fileType": resume.file_type,
        "uploadedAt": _iso(resume.uploaded_at),
        "isPrimary": resume.is_primary,
        "parsedSummary": resume.parsed_summary,
        "extractedSkills": resume.extracted_skills or [],
        "parseStatus": resume.parse_status,
    }


def serialize_application(
    app: Application,
    *,
    include_recruiter_notes: bool,
    job: Job | None = None,
    applicant_count: int = 0,
) -> dict[str, Any]:
    return {
        "id": app.id,
        "jobId": app.job_id,
        "candidateId": app.candidate_id,
        "candidateName": app.candidate_name,
        "candidateEmail": app.candidate_email,
        "candidateHeadline": app.candidate_headline,
        "candidateLocation": app.candidate_location,
        "yearsExperience": app.years_experience,
        "resumeId": app.resume_id,
        "resumeFileName": app.resume_file_name,
        "coverNote": app.cover_note,
        "portfolioUrl": app.portfolio_url,
        "stage": app.stage,
        "appliedAt": _iso(app.applied_at),
        "updatedAt": _iso(app.updated_at),
        "aiMatch": app.ai_match_json or {},
        "stageHistory": [
            {
                "id": ev.id,
                "stage": ev.stage,
                "timestamp": _iso(ev.created_at),
                "actorName": ev.actor_name,
                "actorRole": ev.actor_role,
                "note": ev.note,
            }
            for ev in app.stage_history
        ],
        # CRITICAL privacy control: internal recruiter notes are NEVER exposed to candidates
        "recruiterNotes": (
            [
                {
                    "id": rn.id,
                    "authorName": rn.author_name,
                    "content": rn.content,
                    "createdAt": _iso(rn.created_at),
                }
                for rn in app.recruiter_notes
            ]
            if include_recruiter_notes
            else []
        ),
        "decisionNote": app.decision_note,
        "decidedBy": app.decided_by,
        "decidedAt": _iso(app.decided_at) if app.decided_at else None,
        "job": serialize_job(job, applicant_count) if job else None,
    }


def serialize_interview(interview: Interview) -> dict[str, Any]:
    return {
        "id": interview.id,
        "applicationId": interview.application_id,
        "jobId": interview.job_id,
        "jobTitle": interview.job_title,
        "company": interview.company,
        "candidateId": interview.candidate_id,
        "candidateName": interview.candidate_name,
        "candidateEmail": interview.candidate_email,
        "interviewerName": interview.interviewer_name,
        "interviewerTitle": interview.interviewer_title,
        "scheduledAt": _iso(interview.scheduled_at),
        "durationMinutes": interview.duration_minutes,
        "format": interview.format,
        "locationOrLink": interview.location_or_link,
        "meetingLink": interview.meeting_link,
        "roundName": interview.round_name,
        "status": interview.status,
        "notes": interview.notes,
        "candidateResponseNote": interview.candidate_response_note,
        "createdAt": _iso(interview.created_at),
    }


def serialize_quiz_question_public(q: QuizQuestion) -> dict[str, Any]:
    """Never includes correct_index or explanation."""
    return {
        "id": q.id,
        "companyId": q.company_id,
        "section": q.section,
        "topic": q.topic,
        "question": q.prompt,
        "options": q.options,
    }


def serialize_quiz_attempt(attempt: QuizAttempt) -> dict[str, Any]:
    return {
        "id": attempt.id,
        "candidateId": attempt.candidate_id,
        "companyId": attempt.company_id,
        "companyName": attempt.company_name,
        "submittedAt": _iso(attempt.submitted_at),
        "autoSubmitted": attempt.auto_submitted,
        "totalQuestions": attempt.total_questions,
        "answeredCount": attempt.answered_count,
        "correctCount": attempt.correct_count,
        "scorePercent": attempt.score_percent,
        "sectionScores": attempt.section_scores or [],
        "weakTopics": attempt.weak_topics or [],
        "review": attempt.review or [],
    }


def serialize_resume_analysis(a: ResumeAnalysis) -> dict[str, Any]:
    return {
        "id": a.id,
        "candidateId": a.candidate_id,
        "targetRole": a.target_role,
        "analyzedAt": _iso(a.analyzed_at),
        "overallScore": a.overall_score,
        "matchedKeywords": a.matched_keywords or [],
        "missingKeywords": a.missing_keywords or [],
        "sectionFeedback": a.section_feedback or [],
        "rewrites": a.rewrites or [],
        "safetyNotice": a.safety_notice,
    }


def serialize_roadmap_task(t: RoadmapTask) -> dict[str, Any]:
    return {
        "id": t.id,
        "week": t.week,
        "skill": t.skill,
        "title": t.title,
        "resourceHint": t.resource_hint,
        "completed": t.completed,
        "estimatedHours": t.estimated_hours,
    }


def serialize_mock_question_public(q: MockInterviewQuestion) -> dict[str, Any]:
    """Key points and sample strong answer withheld until submission."""
    return {
        "id": q.id,
        "category": q.category,
        "prompt": q.prompt,
        "keyPoints": [],
        "sampleStrongAnswer": "",
    }


def serialize_mock_submission(s: MockInterviewSubmission) -> dict[str, Any]:
    return {
        "id": s.id,
        "candidateId": s.candidate_id,
        "questionId": s.question_id,
        "category": s.category,
        "prompt": s.prompt,
        "answer": s.answer,
        "score": s.score,
        "strengths": s.strengths or [],
        "improvements": s.improvements or [],
        "betterAnswer": s.better_answer,
        "submittedAt": _iso(s.submitted_at),
    }
