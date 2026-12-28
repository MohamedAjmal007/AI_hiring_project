from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import require_candidate
from app.core.security import get_initials
from app.database import get_db
from app.models import CandidateProfile, Resume, User
from app.schemas import ProfileUpdateRequest
from app.serializers import serialize_profile, serialize_resume
from app.services.resume_parser import ResumeUploadError, validate_and_parse_resume

router = APIRouter(prefix="/candidates/me", tags=["Candidates"])


def _get_or_create_profile(db: Session, user: User) -> CandidateProfile:
    profile = db.scalar(select(CandidateProfile).where(CandidateProfile.user_id == user.id))
    if not profile:
        profile = CandidateProfile(
            user_id=user.id,
            location="Remote",
            headline=user.title,
            summary="",
            years_experience=0,
            skills=[],
            preferred_work_mode="remote",
            experience=[],
            education=[],
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


@router.get("/profile")
def get_my_profile(
    db: Session = Depends(get_db),
    user: User = Depends(require_candidate),
):
    profile = _get_or_create_profile(db, user)
    return serialize_profile(profile, user)


@router.patch("/profile")
def update_my_profile(
    payload: ProfileUpdateRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_candidate),
):
    profile = _get_or_create_profile(db, user)
    updates = payload.model_dump(exclude_unset=True)

    if "name" in updates and updates["name"]:
        user.name = updates["name"].strip()
        user.avatar_initials = get_initials(user.name)
    if "headline" in updates and updates["headline"] is not None:
        user.title = updates["headline"].strip()

    mapping = {
        "phone": "phone",
        "location": "location",
        "headline": "headline",
        "summary": "summary",
        "yearsExperience": "years_experience",
        "skills": "skills",
        "preferredWorkMode": "preferred_work_mode",
        "expectedSalary": "expected_salary",
        "portfolioUrl": "portfolio_url",
        "linkedinUrl": "linkedin_url",
        "githubUrl": "github_url",
        "experience": "experience",
        "education": "education",
    }
    for dto_key, col_key in mapping.items():
        if dto_key in updates:
            setattr(profile, col_key, updates[dto_key])

    db.commit()
    db.refresh(profile)
    db.refresh(user)
    return serialize_profile(profile, user)


@router.get("/resumes")
def list_my_resumes(
    db: Session = Depends(get_db),
    user: User = Depends(require_candidate),
):
    rows = db.scalars(
        select(Resume)
        .where(Resume.candidate_id == user.id)
        .order_by(Resume.uploaded_at.desc())
    ).all()
    return [serialize_resume(r) for r in rows]


@router.post("/resumes", status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_candidate),
):
    raw_bytes = await file.read()
    try:
        file_type, stored_name, extracted_text, extracted_skills, summary = validate_and_parse_resume(
            file.filename or "resume.pdf",
            raw_bytes,
        )
    except ResumeUploadError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message, "status": exc.status_code},
        ) from exc

    # Mark existing resumes non-primary
    existing = db.scalars(select(Resume).where(Resume.candidate_id == user.id)).all()
    for r in existing:
        r.is_primary = False

    resume = Resume(
        candidate_id=user.id,
        original_file_name=file.filename or f"resume.{file_type}",
        stored_file_name=stored_name,
        file_type=file_type,
        file_size_bytes=len(raw_bytes),
        extracted_text=extracted_text,
        parsed_summary=summary,
        extracted_skills=extracted_skills,
        is_primary=True,
        parse_status="parsed",
    )
    db.add(resume)
    db.flush()

    profile = _get_or_create_profile(db, user)
    profile.active_resume_id = resume.id

    db.commit()
    db.refresh(resume)
    return serialize_resume(resume)


@router.patch("/resumes/{resume_id}/primary")
def set_primary_resume(
    resume_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_candidate),
):
    rows = db.scalars(
        select(Resume).where(Resume.candidate_id == user.id).order_by(Resume.uploaded_at.desc())
    ).all()
    target = next((r for r in rows if r.id == resume_id), None)
    if not target:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "RESUME_NOT_FOUND", "message": "Resume not found.", "status": 404},
        )
    for r in rows:
        r.is_primary = r.id == resume_id

    profile = _get_or_create_profile(db, user)
    profile.active_resume_id = resume_id
    db.commit()
    return [serialize_resume(r) for r in rows]


@router.delete("/resumes/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_resume(
    resume_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_candidate),
):
    resume = db.get(Resume, resume_id)
    if not resume or resume.candidate_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "RESUME_NOT_FOUND", "message": "Resume not found.", "status": 404},
        )
    was_primary = resume.is_primary
    db.delete(resume)
    db.flush()

    if was_primary:
        replacement = db.scalar(
            select(Resume)
            .where(Resume.candidate_id == user.id)
            .order_by(Resume.uploaded_at.desc())
        )
        profile = _get_or_create_profile(db, user)
        if replacement:
            replacement.is_primary = True
            profile.active_resume_id = replacement.id
        else:
            profile.active_resume_id = None

    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
