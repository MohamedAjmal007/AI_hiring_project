import re

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import require_candidate
from app.database import get_db
from app.models import (
    CandidateProfile,
    Job,
    MockInterviewQuestion,
    MockInterviewSubmission,
    Quiz,
    QuizAttempt,
    QuizQuestion,
    Resume,
    ResumeAnalysis,
    RoadmapTask,
    User,
)
from app.schemas import (
    MockAnswerRequest,
    QuizCompanyId,
    QuizSubmitRequest,
    ResumeAnalyzeRequest,
    RoadmapRegenerateRequest,
)
from app.serializers import (
    serialize_mock_question_public,
    serialize_mock_submission,
    serialize_quiz_attempt,
    serialize_quiz_question_public,
    serialize_resume_analysis,
    serialize_roadmap_task,
)
from app.services.ai_service import analyze_resume, evaluate_mock_answer

router = APIRouter(prefix="/career-prep", tags=["Career Prep (Private to Candidate)"])

QUIZ_COMPANIES = [
    {
        "id": "tcs",
        "name": "TCS",
        "fullName": "TCS-Style Practice Set",
        "description": "Timed numerical, logical, verbal, and programming fundamentals modeled on typical IT campus assessments.",
        "durationMinutes": 15,
        "questionCount": 10,
        "sections": ["Aptitude", "Reasoning", "Verbal", "Technical"],
    },
    {
        "id": "infosys",
        "name": "Infosys",
        "fullName": "Infosys-Style Practice Set",
        "description": "Analytical reasoning, quantitative word problems, reading precision, and SQL/OOP fundamentals.",
        "durationMinutes": 15,
        "questionCount": 10,
        "sections": ["Aptitude", "Reasoning", "Verbal", "Technical"],
    },
    {
        "id": "wipro",
        "name": "Wipro",
        "fullName": "Wipro-Style Practice Set",
        "description": "Balanced speed drills covering ratios, seating/series logic, grammar usage, and core CS concepts.",
        "durationMinutes": 15,
        "questionCount": 10,
        "sections": ["Aptitude", "Reasoning", "Verbal", "Technical"],
    },
    {
        "id": "zoho",
        "name": "Zoho",
        "fullName": "Zoho-Style Practice Set",
        "description": "Problem-solving oriented aptitude, tricky code output reasoning, clear writing, and data structure basics.",
        "durationMinutes": 18,
        "questionCount": 10,
        "sections": ["Aptitude", "Reasoning", "Verbal", "Technical"],
    },
]

SECTION_ORDER = ["Aptitude", "Reasoning", "Verbal", "Technical"]


def _build_roadmap_rows(candidate_id: str, missing_skills: list[str]) -> list[RoadmapTask]:
    skills = (
        missing_skills[:6]
        if missing_skills
        else ["System Design", "SQL Query Optimization", "Automated Testing", "Communication"]
    )
    rows: list[RoadmapTask] = []
    order = 0
    for idx, skill in enumerate(skills):
        week = (idx // 2) + 1
        slug = re.sub(r"[^a-z0-9]+", "-", skill.lower()).strip("-") or "skill"
        rows.append(
            RoadmapTask(
                id=f"rm-{candidate_id[-6:]}-{slug}-learn-{order}",
                candidate_id=candidate_id,
                week=week,
                skill=skill,
                title=f"Review core fundamentals and common patterns for {skill}",
                resource_hint="Official docs + 30 min hands-on notes",
                completed=False,
                estimated_hours=2,
                sort_order=order,
            )
        )
        order += 1
        rows.append(
            RoadmapTask(
                id=f"rm-{candidate_id[-6:]}-{slug}-build-{order}",
                candidate_id=candidate_id,
                week=min(week + 1, 4),
                skill=skill,
                title=f"Build or refactor one small example using {skill}",
                resource_hint="Short portfolio demo or unit-tested snippet",
                completed=False,
                estimated_hours=3,
                sort_order=order,
            )
        )
        order += 1
    rows.sort(key=lambda r: (r.week, r.sort_order))
    return rows


# ---------------- Company Quizzes (server-side answer keys!) ----------------

def _serialize_quiz(quiz: Quiz) -> dict:
    return {
        "id": quiz.id,
        "name": quiz.name,
        "fullName": quiz.full_name,
        "description": quiz.description,
        "durationMinutes": quiz.duration_minutes,
        "questionCount": quiz.question_count,
        "sections": quiz.sections or SECTION_ORDER,
    }


def _get_quiz_company(db: Session, company_id: str) -> dict | None:
    quiz = db.get(Quiz, company_id)
    if quiz:
        return _serialize_quiz(quiz)
    return next((c for c in QUIZ_COMPANIES if c["id"] == company_id), None)


@router.get("/quizzes/companies")
def list_quiz_companies(
    db: Session = Depends(get_db),
    _candidate: User = Depends(require_candidate),
):
    rows = list(db.scalars(select(Quiz).order_by(Quiz.id)).all())
    if rows:
        order = {c["id"]: i for i, c in enumerate(QUIZ_COMPANIES)}
        rows.sort(key=lambda r: order.get(r.id, 99))
        return [_serialize_quiz(r) for r in rows]
    return QUIZ_COMPANIES


@router.get("/quizzes/attempts")
def list_quiz_attempts(
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    rows = db.scalars(
        select(QuizAttempt)
        .where(QuizAttempt.candidate_id == candidate.id)
        .order_by(QuizAttempt.submitted_at.desc())
    ).all()
    return [serialize_quiz_attempt(a) for a in rows]


@router.get("/quizzes/{company_id}/start")
def start_quiz(
    company_id: QuizCompanyId,
    db: Session = Depends(get_db),
    _candidate: User = Depends(require_candidate),
):
    company = _get_quiz_company(db, company_id)
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "QUIZ_NOT_FOUND", "message": "Practice quiz set not found.", "status": 404},
        )
    questions = db.scalars(
        select(QuizQuestion).where(QuizQuestion.company_id == company_id).order_by(QuizQuestion.id)
    ).all()
    # Notice: correct_index and explanation are strictly withheld here
    return {
        "company": company,
        "questions": [serialize_quiz_question_public(q) for q in questions],
    }


@router.post("/quizzes/{company_id}/submit", status_code=status.HTTP_201_CREATED)
def submit_quiz(
    company_id: QuizCompanyId,
    payload: QuizSubmitRequest,
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    company = _get_quiz_company(db, company_id)
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "QUIZ_NOT_FOUND", "message": "Practice quiz set not found.", "status": 404},
        )
    questions = db.scalars(
        select(QuizQuestion).where(QuizQuestion.company_id == company_id).order_by(QuizQuestion.id)
    ).all()

    review = []
    for q in questions:
        selected = payload.answers.get(q.id)
        is_correct = selected is not None and selected == q.correct_index
        review.append(
            {
                "questionId": q.id,
                "section": q.section,
                "topic": q.topic,
                "question": q.prompt,
                "options": q.options,
                "selectedIndex": selected,
                "correctIndex": q.correct_index,
                "isCorrect": is_correct,
                "explanation": q.explanation,
            }
        )

    correct_count = sum(1 for r in review if r["isCorrect"])
    answered_count = sum(1 for r in review if r["selectedIndex"] is not None)
    total = len(questions)
    score_percent = round((correct_count / total) * 100) if total > 0 else 0

    section_scores = []
    for section in SECTION_ORDER:
        items = [r for r in review if r["section"] == section]
        if items:
            sec_correct = sum(1 for r in items if r["isCorrect"])
            section_scores.append(
                {
                    "section": section,
                    "correct": sec_correct,
                    "total": len(items),
                    "percent": round((sec_correct / len(items)) * 100),
                }
            )

    weak_topics = list(
        dict.fromkeys(f"{r['section']}: {r['topic']}" for r in review if not r["isCorrect"])
    )

    attempt = QuizAttempt(
        candidate_id=candidate.id,
        company_id=company_id,
        company_name=company["name"],
        auto_submitted=payload.autoSubmitted,
        total_questions=total,
        answered_count=answered_count,
        correct_count=correct_count,
        score_percent=score_percent,
        section_scores=section_scores,
        weak_topics=weak_topics,
        review=review,
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)
    return serialize_quiz_attempt(attempt)


# ---------------- Resume Analyzer ----------------

@router.post("/resume-analyzer", status_code=status.HTTP_201_CREATED)
def run_resume_analyzer(
    payload: ResumeAnalyzeRequest,
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    profile = db.scalar(select(CandidateProfile).where(CandidateProfile.user_id == candidate.id))
    has_links = bool(
        profile and (profile.portfolio_url or profile.linkedin_url or profile.github_url)
    )

    result = analyze_resume(
        target_role=payload.targetRole.strip(),
        resume_text=payload.resumeText,
        profile_skills=(profile.skills if profile else []),
        profile_summary=(profile.summary if profile else ""),
        has_links=has_links,
        required_keywords=payload.requiredKeywords,
    )

    record = ResumeAnalysis(
        candidate_id=candidate.id,
        target_role=payload.targetRole.strip(),
        overall_score=result["overallScore"],
        matched_keywords=result["matchedKeywords"],
        missing_keywords=result["missingKeywords"],
        section_feedback=result["sectionFeedback"],
        rewrites=result["rewrites"],
        safety_notice=result["safetyNotice"],
    )
    db.add(record)

    existing_tasks = db.scalar(
        select(RoadmapTask).where(RoadmapTask.candidate_id == candidate.id)
    )
    if not existing_tasks and result["missingKeywords"]:
        for row in _build_roadmap_rows(candidate.id, result["missingKeywords"]):
            db.add(row)

    db.commit()
    db.refresh(record)
    return serialize_resume_analysis(record)


@router.get("/resume-analyzer/latest")
def get_latest_resume_analysis(
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    row = db.scalar(
        select(ResumeAnalysis)
        .where(ResumeAnalysis.candidate_id == candidate.id)
        .order_by(ResumeAnalysis.analyzed_at.desc())
    )
    return serialize_resume_analysis(row) if row else None


# ---------------- Skill Roadmap ----------------

@router.get("/roadmap")
def get_roadmap(
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    tasks = db.scalars(
        select(RoadmapTask)
        .where(RoadmapTask.candidate_id == candidate.id)
        .order_by(RoadmapTask.week.asc(), RoadmapTask.sort_order.asc())
    ).all()
    if tasks:
        return [serialize_roadmap_task(t) for t in tasks]

    latest = db.scalar(
        select(ResumeAnalysis)
        .where(ResumeAnalysis.candidate_id == candidate.id)
        .order_by(ResumeAnalysis.analyzed_at.desc())
    )
    missing: list[str] = []
    if latest and latest.missing_keywords:
        missing = list(latest.missing_keywords)
    else:
        profile = db.scalar(select(CandidateProfile).where(CandidateProfile.user_id == candidate.id))
        owned = {s.lower() for s in (profile.skills if profile else [])}
        counts: dict[str, int] = {}
        for job in db.scalars(select(Job).where(Job.status == "open")).all():
            for skill in job.skills or []:
                if skill.lower() not in owned:
                    counts[skill] = counts.get(skill, 0) + 1
        missing = [k for k, _ in sorted(counts.items(), key=lambda x: x[1], reverse=True)[:6]]

    created = _build_roadmap_rows(candidate.id, missing)
    for row in created:
        db.add(row)
    db.commit()
    return [serialize_roadmap_task(t) for t in created]


@router.patch("/roadmap/{task_id}/toggle")
def toggle_roadmap_task(
    task_id: str,
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    task = db.get(RoadmapTask, task_id)
    if not task or task.candidate_id != candidate.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "TASK_NOT_FOUND", "message": "Roadmap task not found.", "status": 404},
        )
    task.completed = not task.completed
    db.commit()
    tasks = db.scalars(
        select(RoadmapTask)
        .where(RoadmapTask.candidate_id == candidate.id)
        .order_by(RoadmapTask.week.asc(), RoadmapTask.sort_order.asc())
    ).all()
    return [serialize_roadmap_task(t) for t in tasks]


@router.post("/roadmap/regenerate")
def regenerate_roadmap(
    payload: RoadmapRegenerateRequest,
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    old = db.scalars(select(RoadmapTask).where(RoadmapTask.candidate_id == candidate.id)).all()
    for t in old:
        db.delete(t)
    db.flush()

    created = _build_roadmap_rows(candidate.id, payload.missingSkills)
    for row in created:
        db.add(row)
    db.commit()
    return [serialize_roadmap_task(t) for t in created]


# ---------------- Mock Interview ----------------

@router.get("/mock-interview/questions")
def list_mock_questions(
    db: Session = Depends(get_db),
    _candidate: User = Depends(require_candidate),
):
    rows = db.scalars(select(MockInterviewQuestion).order_by(MockInterviewQuestion.id)).all()
    return [serialize_mock_question_public(q) for q in rows]


@router.post("/mock-interview/submit", status_code=status.HTTP_201_CREATED)
def submit_mock_answer(
    payload: MockAnswerRequest,
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    question = db.get(MockInterviewQuestion, payload.questionId)
    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "QUESTION_NOT_FOUND", "message": "Mock interview question not found.", "status": 404},
        )

    evaluated = evaluate_mock_answer(
        answer=payload.answer,
        key_points=question.key_points or [],
        sample_strong_answer=question.sample_strong_answer,
    )
    record = MockInterviewSubmission(
        candidate_id=candidate.id,
        question_id=question.id,
        category=question.category,
        prompt=question.prompt,
        answer=payload.answer.strip(),
        score=evaluated["score"],
        strengths=evaluated["strengths"],
        improvements=evaluated["improvements"],
        better_answer=evaluated["betterAnswer"],
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return serialize_mock_submission(record)


@router.get("/mock-interview/history")
def list_mock_history(
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    rows = db.scalars(
        select(MockInterviewSubmission)
        .where(MockInterviewSubmission.candidate_id == candidate.id)
        .order_by(MockInterviewSubmission.submitted_at.desc())
    ).all()
    return [serialize_mock_submission(r) for r in rows]


# ---------------- My Progress & Readiness Score ----------------

@router.get("/progress")
def get_progress(
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    attempts = db.scalars(
        select(QuizAttempt).where(QuizAttempt.candidate_id == candidate.id)
    ).all()
    latest_analysis = db.scalar(
        select(ResumeAnalysis)
        .where(ResumeAnalysis.candidate_id == candidate.id)
        .order_by(ResumeAnalysis.analyzed_at.desc())
    )
    tasks = db.scalars(
        select(RoadmapTask).where(RoadmapTask.candidate_id == candidate.id)
    ).all()
    mocks = db.scalars(
        select(MockInterviewSubmission).where(MockInterviewSubmission.candidate_id == candidate.id)
    ).all()
    profile = db.scalar(select(CandidateProfile).where(CandidateProfile.user_id == candidate.id))
    has_resume = (
        db.scalar(select(Resume.id).where(Resume.candidate_id == candidate.id)) is not None
    )

    quiz_avg = round(sum(a.score_percent for a in attempts) / len(attempts)) if attempts else 0
    resume_score = latest_analysis.overall_score if latest_analysis else 0
    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.completed)
    roadmap_percent = round((completed_tasks / total_tasks) * 100) if total_tasks > 0 else 0
    mock_score = round(sum(m.score for m in mocks) / len(mocks)) if mocks else 0

    checks = [
        bool(profile and len(profile.headline.strip()) >= 5),
        bool(profile and len(profile.summary.strip()) >= 20),
        bool(profile and len(profile.skills or []) >= 3),
        bool(profile and len(profile.experience or []) > 0),
        bool(profile and (profile.portfolio_url or profile.linkedin_url or profile.github_url)),
        has_resume,
    ]
    profile_percent = round((sum(1 for c in checks if c) / len(checks)) * 100)

    overall_score = round(
        0.30 * quiz_avg
        + 0.25 * resume_score
        + 0.20 * roadmap_percent
        + 0.15 * mock_score
        + 0.10 * profile_percent
    )

    return {
        "overallScore": overall_score,
        "quizAvg": quiz_avg,
        "resumeScore": resume_score,
        "roadmapPercent": roadmap_percent,
        "mockScore": mock_score,
        "profilePercent": profile_percent,
        "formulaLabel": (
            "Readiness = 0.30 × Quiz Avg + 0.25 × Resume Score + 0.20 × Roadmap % "
            "+ 0.15 × Mock Interview Avg + 0.10 × Profile Completeness"
        ),
        "weeklyTrend": [
            {"week": "Wk 1", "score": max(10, round(overall_score * 0.45))},
            {"week": "Wk 2", "score": max(15, round(overall_score * 0.65))},
            {"week": "Wk 3", "score": max(20, round(overall_score * 0.85))},
            {"week": "Now", "score": overall_score},
        ],
        "quizCount": len(attempts),
        "mockCount": len(mocks),
        "completedRoadmapTasks": completed_tasks,
        "totalRoadmapTasks": total_tasks,
    }
