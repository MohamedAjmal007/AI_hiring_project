from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.deps import get_optional_user, require_recruiter
from app.database import get_db
from app.models import Application, Job, JobSkill, User
from app.schemas import JobCreateRequest, JobStatusUpdateRequest, JobUpdateRequest
from app.serializers import serialize_job

router = APIRouter(prefix="/jobs", tags=["Jobs"])


def _applicant_counts(db: Session) -> dict[str, int]:
    rows = db.execute(
        select(Application.job_id, func.count(Application.id)).group_by(Application.job_id)
    ).all()
    return {job_id: count for job_id, count in rows}


def _sync_job_skills(db: Session, job: Job) -> None:
    """Keep normalized job_skills table in sync with jobs.skills JSONB column."""
    desired: dict[str, str] = {}
    for raw in job.skills or []:
        cleaned = str(raw).strip()
        if cleaned and cleaned.lower() not in desired:
            desired[cleaned.lower()] = cleaned[:120]

    existing_rows = list(db.scalars(select(JobSkill).where(JobSkill.job_id == job.id)).all())
    existing_keys = set()
    for row in existing_rows:
        key = row.skill_name.lower()
        if key not in desired:
            db.delete(row)
        else:
            existing_keys.add(key)

    for key, skill_name in desired.items():
        if key not in existing_keys:
            db.add(JobSkill(job_id=job.id, skill_name=skill_name))


@router.get("/departments")
def list_departments(db: Session = Depends(get_db)):
    rows = db.scalars(select(Job.department).distinct().order_by(Job.department)).all()
    return list(rows)


@router.get("")
def list_jobs(
    query: str | None = Query(default=None),
    location: str | None = Query(default=None),
    workMode: str | None = Query(default=None),
    employmentType: str | None = Query(default=None),
    experienceLevel: str | None = Query(default=None),
    department: str | None = Query(default=None),
    minSalary: int | None = Query(default=None),
    sort: str = Query(default="newest"),
    includeClosed: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    stmt = select(Job)
    allow_closed = includeClosed and current_user is not None and current_user.role == "recruiter"
    if not allow_closed:
        stmt = stmt.where(Job.status == "open")

    jobs = list(db.scalars(stmt).all())

    if query and query.strip():
        q = query.strip().lower()
        jobs = [
            j for j in jobs
            if q in j.title.lower()
            or q in j.company.lower()
            or q in j.department.lower()
            or q in j.summary.lower()
            or any(q in s.lower() for s in (j.skills or []))
        ]
    if location and location.strip():
        loc = location.strip().lower()
        jobs = [j for j in jobs if loc in j.location.lower()]
    if workMode and workMode != "all":
        jobs = [j for j in jobs if j.work_mode == workMode]
    if employmentType and employmentType != "all":
        jobs = [j for j in jobs if j.employment_type == employmentType]
    if experienceLevel and experienceLevel != "all":
        jobs = [j for j in jobs if j.experience_level == experienceLevel]
    if department and department != "all":
        jobs = [j for j in jobs if j.department == department]
    if minSalary and minSalary > 0:
        jobs = [j for j in jobs if j.salary_max >= minSalary]

    counts = _applicant_counts(db)
    if sort == "salary_desc":
        jobs.sort(key=lambda j: j.salary_max, reverse=True)
    elif sort == "salary_asc":
        jobs.sort(key=lambda j: j.salary_min)
    elif sort == "applicants_desc":
        jobs.sort(key=lambda j: counts.get(j.id, 0), reverse=True)
    else:
        jobs.sort(key=lambda j: j.posted_at, reverse=True)

    return [serialize_job(j, counts.get(j.id, 0)) for j in jobs]


@router.get("/{job_id}")
def get_job(job_id: str, db: Session = Depends(get_db)):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "JOB_NOT_FOUND", "message": "This job posting could not be found.", "status": 404},
        )
    count = db.scalar(select(func.count(Application.id)).where(Application.job_id == job_id)) or 0
    return serialize_job(job, count)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_job(
    payload: JobCreateRequest,
    db: Session = Depends(get_db),
    recruiter: User = Depends(require_recruiter),
):
    job = Job(
        title=payload.title.strip(),
        company=payload.company.strip(),
        department=payload.department.strip(),
        location=payload.location.strip(),
        work_mode=payload.workMode,
        employment_type=payload.employmentType,
        experience_level=payload.experienceLevel,
        salary_min=payload.salaryMin,
        salary_max=payload.salaryMax,
        currency=payload.currency,
        summary=payload.summary.strip(),
        description=payload.description.strip(),
        responsibilities=payload.responsibilities,
        requirements=payload.requirements,
        nice_to_have=payload.niceToHave,
        skills=payload.skills,
        status=payload.status,
        posted_by=recruiter.id,
        closing_date=payload.closingDate or None,
    )
    db.add(job)
    db.flush()
    _sync_job_skills(db, job)
    db.commit()
    db.refresh(job)
    return serialize_job(job, 0)


@router.put("/{job_id}")
def update_job(
    job_id: str,
    payload: JobUpdateRequest,
    db: Session = Depends(get_db),
    _recruiter: User = Depends(require_recruiter),
):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "JOB_NOT_FOUND", "message": "Job posting not found.", "status": 404},
        )

    mapping = {
        "title": "title",
        "company": "company",
        "department": "department",
        "location": "location",
        "workMode": "work_mode",
        "employmentType": "employment_type",
        "experienceLevel": "experience_level",
        "salaryMin": "salary_min",
        "salaryMax": "salary_max",
        "currency": "currency",
        "summary": "summary",
        "description": "description",
        "responsibilities": "responsibilities",
        "requirements": "requirements",
        "niceToHave": "nice_to_have",
        "skills": "skills",
        "status": "status",
        "closingDate": "closing_date",
    }
    updates = payload.model_dump(exclude_unset=True)
    for dto_key, col_key in mapping.items():
        if dto_key in updates:
            setattr(job, col_key, updates[dto_key])

    if job.salary_max < job.salary_min:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "INVALID_SALARY_RANGE", "message": "Maximum salary must be >= minimum salary.", "status": 400},
        )

    if "skills" in updates:
        _sync_job_skills(db, job)

    db.commit()
    db.refresh(job)
    count = db.scalar(select(func.count(Application.id)).where(Application.job_id == job_id)) or 0
    return serialize_job(job, count)


@router.patch("/{job_id}/status")
def update_job_status(
    job_id: str,
    payload: JobStatusUpdateRequest,
    db: Session = Depends(get_db),
    _recruiter: User = Depends(require_recruiter),
):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "JOB_NOT_FOUND", "message": "Job posting not found.", "status": 404},
        )
    job.status = payload.status
    if "skills" in updates:
        _sync_job_skills(db, job)

    db.commit()
    db.refresh(job)
    count = db.scalar(select(func.count(Application.id)).where(Application.job_id == job_id)) or 0
    return serialize_job(job, count)


@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_job(
    job_id: str,
    db: Session = Depends(get_db),
    _recruiter: User = Depends(require_recruiter),
):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "JOB_NOT_FOUND", "message": "Job posting not found.", "status": 404},
        )
    db.delete(job)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
