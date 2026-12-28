from datetime import datetime, timezone
import re

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_recruiter
from app.database import get_db
from app.models import Application, ApplicationStageHistory, Interview, Job, User
from app.schemas import (
    InterviewCreateRequest,
    InterviewMeetingLinkRequest,
    InterviewStatusRequest,
)
from app.serializers import serialize_interview

router = APIRouter(prefix="/interviews", tags=["Interviews"])

GOOGLE_MEET_PATTERN = re.compile(
    r"^https://meet\.google\.com/([a-z]{3}-[a-z]{4}-[a-z]{3})$",
    re.IGNORECASE,
)


def normalize_google_meet_link(raw: str | None) -> str | None:
    """
    Validate and normalize a Google Meet link.
    - Empty / whitespace-only -> None (optional; UI shows 'Meeting link not added yet').
    - Trims extra whitespace.
    - Prepends https:// if missing.
    - Strips trailing slash.
    - Accepts ONLY https://meet.google.com/abc-defg-hij.
    """
    if raw is None:
        return None
    cleaned = raw.strip()
    if not cleaned:
        return None

    # Strip any internal stray spaces pasted around the URL? Only reject if spaces remain inside
    if re.search(r"\s", cleaned):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "INVALID_MEETING_LINK",
                "message": "Enter a valid Google Meet link like https://meet.google.com/abc-defg-hij",
                "status": 400,
            },
        )

    if cleaned.lower().startswith("http://"):
        cleaned = "https://" + cleaned[7:]
    elif not cleaned.lower().startswith("https://"):
        cleaned = "https://" + cleaned

    cleaned = cleaned.rstrip("/")
    match = GOOGLE_MEET_PATTERN.match(cleaned)
    if not match:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "code": "INVALID_MEETING_LINK",
                "message": "Enter a valid Google Meet link like https://meet.google.com/abc-defg-hij",
                "status": 400,
            },
        )

    return f"https://meet.google.com/{match.group(1).lower()}"


@router.get("")
def list_interviews(
    jobId: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role == "candidate":
        # Candidate sees ONLY interviews they were invited to
        stmt = select(Interview).where(Interview.candidate_id == current_user.id)
    else:
        # Recruiter sees ONLY interviews for jobs they own
        stmt = (
            select(Interview)
            .join(Job, Job.id == Interview.job_id)
            .where(Job.posted_by == current_user.id)
        )
        if jobId and jobId != "all":
            stmt = stmt.where(Interview.job_id == jobId)

    rows = db.scalars(stmt.order_by(Interview.scheduled_at.asc())).all()
    return [serialize_interview(i) for i in rows]


@router.post("", status_code=status.HTTP_201_CREATED)
def schedule_interview(
    payload: InterviewCreateRequest,
    db: Session = Depends(get_db),
    recruiter: User = Depends(require_recruiter),
):
    app = db.get(Application, payload.applicationId)
    if not app:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "APPLICATION_NOT_FOUND", "message": "Selected application not found.", "status": 404},
        )
    job = db.get(Job, app.job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "JOB_NOT_FOUND", "message": "Associated job posting not found.", "status": 404},
        )
    if job.posted_by != recruiter.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "FORBIDDEN_JOB_OWNER",
                "message": "Only the recruiter who owns this job can schedule interviews or add a meeting link.",
                "status": 403,
            },
        )

    meeting_link = normalize_google_meet_link(payload.meetingLink)

    try:
        dt = datetime.fromisoformat(payload.scheduledAt.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "INVALID_DATETIME", "message": "Provide a valid ISO datetime.", "status": 400},
        ) from exc

    location_or_link = (payload.locationOrLink or "").strip()
    if payload.format == "video" and not location_or_link:
        location_or_link = "Google Meet"

    interview = Interview(
        application_id=app.id,
        job_id=job.id,
        job_title=job.title,
        company=job.company,
        candidate_id=app.candidate_id,
        candidate_name=app.candidate_name,
        candidate_email=app.candidate_email,
        interviewer_name=payload.interviewerName.strip(),
        interviewer_title=payload.interviewerTitle.strip(),
        scheduled_at=dt,
        duration_minutes=payload.durationMinutes,
        format=payload.format,
        location_or_link=location_or_link,
        meeting_link=meeting_link,
        round_name=payload.roundName.strip(),
        status="scheduled",
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(interview)

    if app.stage in {"Applied", "Screening"}:
        app.stage = "Interview"
        db.add(
            ApplicationStageHistory(
                application_id=app.id,
                stage="Interview",
                actor_id=recruiter.id,
                actor_name=recruiter.name,
                actor_role=recruiter.role,
                note=f'Scheduled "{interview.round_name}" interview with {interview.interviewer_name}.',
            )
        )

    db.commit()
    db.refresh(interview)
    return serialize_interview(interview)


@router.patch("/{interview_id}/link")
def update_interview_meeting_link(
    interview_id: str,
    payload: InterviewMeetingLinkRequest,
    db: Session = Depends(get_db),
    recruiter: User = Depends(require_recruiter),
):
    interview = db.get(Interview, interview_id)
    if not interview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "INTERVIEW_NOT_FOUND", "message": "Interview not found.", "status": 404},
        )
    job = db.get(Job, interview.job_id)
    if not job or job.posted_by != recruiter.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "FORBIDDEN_JOB_OWNER",
                "message": "Only the recruiter who owns this job can update the meeting link.",
                "status": 403,
            },
        )

    interview.meeting_link = normalize_google_meet_link(payload.meetingLink)
    if interview.format == "video" and not interview.location_or_link:
        interview.location_or_link = "Google Meet"
    db.commit()
    db.refresh(interview)
    return serialize_interview(interview)


@router.patch("/{interview_id}/status")
def update_interview_status(
    interview_id: str,
    payload: InterviewStatusRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    interview = db.get(Interview, interview_id)
    if not interview:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "INTERVIEW_NOT_FOUND", "message": "Interview not found.", "status": 404},
        )

    if current_user.role == "candidate":
        if interview.candidate_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"code": "FORBIDDEN", "message": "You cannot modify another candidate's interview.", "status": 403},
            )
        if payload.status not in {"confirmed", "reschedule_requested"}:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"code": "FORBIDDEN_STATUS", "message": "Candidates may only confirm or request reschedule.", "status": 403},
            )
    else:
        job = db.get(Job, interview.job_id)
        if not job or job.posted_by != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"code": "FORBIDDEN_JOB_OWNER", "message": "Only the job owner can update this interview.", "status": 403},
            )

    interview.status = payload.status
    if payload.responseNote:
        interview.candidate_response_note = payload.responseNote.strip()

    db.commit()
    db.refresh(interview)
    return serialize_interview(interview)
