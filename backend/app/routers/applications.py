from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.deps import get_current_user, require_candidate, require_recruiter
from app.database import get_db
from app.models import (
    Application,
    ApplicationStageHistory,
    CandidateProfile,
    Job,
    RecruiterNote,
    Resume,
    User,
)
from app.schemas import ApplicationCreateRequest, RecruiterNoteRequest, StageUpdateRequest
from app.serializers import serialize_application
from app.services.ai_service import compute_job_match

router = APIRouter(prefix="/applications", tags=["Applications"])


def _load_app(db: Session, application_id: str) -> Application | None:
    return db.scalar(
        select(Application)
        .options(
            selectinload(Application.job),
            selectinload(Application.stage_history),
            selectinload(Application.recruiter_notes),
        )
        .where(Application.id == application_id)
    )


def _job_count(db: Session, job_id: str) -> int:
    return db.scalar(select(func.count(Application.id)).where(Application.job_id == job_id)) or 0


@router.get("/me")
def list_my_applications(
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    rows = db.scalars(
        select(Application)
        .options(
            selectinload(Application.job),
            selectinload(Application.stage_history),
            selectinload(Application.recruiter_notes),
        )
        .where(Application.candidate_id == candidate.id)
        .order_by(Application.applied_at.desc())
    ).all()
    return [
        serialize_application(a, include_recruiter_notes=False, job=a.job, applicant_count=_job_count(db, a.job_id))
        for a in rows
    ]


@router.get("")
def list_all_applications(
    jobId: str | None = Query(default=None),
    stage: str | None = Query(default=None),
    query: str | None = Query(default=None),
    sort: str = Query(default="score_desc"),
    db: Session = Depends(get_db),
    _recruiter: User = Depends(require_recruiter),
):
    stmt = select(Application).options(
        selectinload(Application.job),
        selectinload(Application.stage_history),
        selectinload(Application.recruiter_notes),
    )
    if jobId and jobId != "all":
        stmt = stmt.where(Application.job_id == jobId)
    if stage and stage != "all":
        stmt = stmt.where(Application.stage == stage)

    rows = list(db.scalars(stmt).all())

    if query and query.strip():
        q = query.strip().lower()
        rows = [
            a for a in rows
            if q in a.candidate_name.lower()
            or q in a.candidate_headline.lower()
            or any(q in s.lower() for s in (a.ai_match_json or {}).get("matchedSkills", []))
            or any(q in s.lower() for s in (a.ai_match_json or {}).get("missingSkills", []))
        ]

    if sort == "score_asc":
        rows.sort(key=lambda a: a.ai_overall_score)
    elif sort == "newest":
        rows.sort(key=lambda a: a.applied_at, reverse=True)
    else:
        rows.sort(key=lambda a: a.ai_overall_score, reverse=True)

    return [
        serialize_application(a, include_recruiter_notes=True, job=a.job, applicant_count=_job_count(db, a.job_id))
        for a in rows
    ]


@router.get("/{application_id}")
def get_application(
    application_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    app = _load_app(db, application_id)
    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "APPLICATION_NOT_FOUND", "message": "Application record not found.", "status": 404},
        )
    if current_user.role == "candidate" and app.candidate_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "FORBIDDEN", "message": "You can only view your own applications.", "status": 403},
        )
    return serialize_application(
        app,
        include_recruiter_notes=current_user.role == "recruiter",
        job=app.job,
        applicant_count=_job_count(db, app.job_id),
    )


@router.post("", status_code=status.HTTP_201_CREATED)
def submit_application(
    payload: ApplicationCreateRequest,
    db: Session = Depends(get_db),
    candidate: User = Depends(require_candidate),
):
    job = db.get(Job, payload.jobId)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "JOB_NOT_FOUND", "message": "Job posting no longer exists.", "status": 404},
        )
    if job.status != "open":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "JOB_CLOSED", "message": "This role is not currently accepting applications.", "status": 400},
        )
    existing = db.scalar(
        select(Application).where(
            Application.job_id == job.id, Application.candidate_id == candidate.id
        )
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "ALREADY_APPLIED", "message": "You have already applied to this position.", "status": 409},
        )

    profile = db.scalar(select(CandidateProfile).where(CandidateProfile.user_id == candidate.id))
    resume = None
    if payload.resumeId:
        resume = db.get(Resume, payload.resumeId)
        if not resume or resume.candidate_id != candidate.id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"code": "INVALID_RESUME", "message": "Selected resume does not belong to you.", "status": 400},
            )

    candidate_skills = list(
        set((profile.skills if profile else []) + (resume.extracted_skills if resume else []))
    )
    years_exp = profile.years_experience if profile else 0
    pref_mode = profile.preferred_work_mode if profile else job.work_mode

    # Advisory AI match — excludes name, gender, age, photo, religion, caste, address
    ai_match = compute_job_match(
        candidate_skills=candidate_skills,
        years_experience=years_exp,
        preferred_work_mode=pref_mode,
        job_skills=job.skills or [],
        job_experience_level=job.experience_level,
        job_work_mode=job.work_mode,
    )

    new_app = Application(
        job_id=job.id,
        candidate_id=candidate.id,
        candidate_name=candidate.name,
        candidate_email=candidate.email,
        candidate_headline=(profile.headline if profile else candidate.title),
        candidate_location=(profile.location if profile else "Remote"),
        years_experience=years_exp,
        resume_id=resume.id if resume else None,
        resume_file_name=resume.original_file_name if resume else payload.resumeFileName,
        cover_note=payload.coverNote.strip(),
        portfolio_url=(payload.portfolioUrl or (profile.portfolio_url if profile else None)),
        # Always starts in Applied — NEVER auto-rejected
        stage="Applied",
        ai_overall_score=ai_match["overallScore"],
        ai_tier=ai_match["tier"],
        ai_match_json=ai_match,
    )
    db.add(new_app)
    db.flush()

    db.add(
        ApplicationStageHistory(
            application_id=new_app.id,
            stage="Applied",
            actor_id=candidate.id,
            actor_name=candidate.name,
            actor_role="candidate",
            note=f"Submitted application with {resume.original_file_name}." if resume else "Submitted application.",
        )
    )
    db.commit()

    loaded = _load_app(db, new_app.id)
    assert loaded is not None
    return serialize_application(loaded, include_recruiter_notes=False, job=loaded.job, applicant_count=_job_count(db, job.id))


@router.patch("/{application_id}/stage")
def update_stage(
    application_id: str,
    payload: StageUpdateRequest,
    db: Session = Depends(get_db),
    recruiter: User = Depends(require_recruiter),
):
    app = _load_app(db, application_id)
    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "APPLICATION_NOT_FOUND", "message": "Application not found.", "status": 404},
        )

    app.stage = payload.stage
    if payload.stage in {"Offer", "Rejected"}:
        app.decision_note = payload.note.strip() if payload.note else app.decision_note
        app.decided_by = recruiter.name
        app.decided_at = datetime.now(timezone.utc)

    db.add(
        ApplicationStageHistory(
            application_id=app.id,
            stage=payload.stage,
            actor_id=recruiter.id,
            actor_name=recruiter.name,
            actor_role=recruiter.role,
            note=payload.note.strip() if payload.note else f"Moved to {payload.stage} stage by {recruiter.name}.",
        )
    )
    db.commit()

    loaded = _load_app(db, application_id)
    assert loaded is not None
    return serialize_application(loaded, include_recruiter_notes=True, job=loaded.job, applicant_count=_job_count(db, loaded.job_id))


@router.post("/{application_id}/notes", status_code=status.HTTP_201_CREATED)
def add_recruiter_note(
    application_id: str,
    payload: RecruiterNoteRequest,
    db: Session = Depends(get_db),
    recruiter: User = Depends(require_recruiter),
):
    app = _load_app(db, application_id)
    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "APPLICATION_NOT_FOUND", "message": "Application not found.", "status": 404},
        )

    db.add(
        RecruiterNote(
            application_id=app.id,
            author_id=recruiter.id,
            author_name=recruiter.name,
            content=payload.content.strip(),
        )
    )
    db.commit()

    loaded = _load_app(db, application_id)
    assert loaded is not None
    return serialize_application(loaded, include_recruiter_notes=True, job=loaded.job, applicant_count=_job_count(db, loaded.job_id))
