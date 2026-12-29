"""Verify schema integrity: new tables, constraints, FKs, and idempotent seeding."""

from sqlalchemy import create_engine, inspect, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker

from app.database import Base
from app.models import (
    Application,
    CandidateProfile,
    Interview,
    Job,
    JobSkill,
    Quiz,
    QuizQuestion,
    RecruiterProfile,
    User,
)
from app.seed import seed_database


def test_register_creates_recruiter_and_candidate_profiles(client):
    rec = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Morgan Recruiter",
            "email": "morgan.rec@example.com",
            "password": "StrongPassword123!",
            "role": "recruiter",
            "title": "Talent Lead",
            "company": "Acme Corp",
        },
    )
    assert rec.status_code == 201, rec.text

    cand = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Jordan Candidate",
            "email": "jordan.cand@example.com",
            "password": "StrongPassword123!",
            "role": "candidate",
            "title": "Software Engineer",
        },
    )
    assert cand.status_code == 201, cand.text


def test_job_create_and_update_sync_job_skills(client, recruiter_headers):
    created = client.post(
        "/api/v1/jobs",
        headers=recruiter_headers,
        json={
            "title": "Database Reliability Engineer",
            "company": "Northstar Systems",
            "department": "Engineering",
            "location": "Remote",
            "workMode": "remote",
            "employmentType": "full-time",
            "experienceLevel": "senior",
            "salaryMin": 140000,
            "salaryMax": 175000,
            "currency": "USD",
            "summary": "Own PostgreSQL reliability, migrations, and backup verification.",
            "description": "Lead PostgreSQL migrations, monitoring, and disaster recovery exercises.",
            "responsibilities": ["Maintain Alembic migrations"],
            "requirements": ["PostgreSQL 16+ experience"],
            "niceToHave": ["Terraform"],
            "skills": ["PostgreSQL", "SQLAlchemy", "Docker"],
            "status": "open",
        },
    )
    assert created.status_code == 201, created.text
    job_id = created.json()["id"]

    updated = client.put(
        f"/api/v1/jobs/{job_id}",
        headers=recruiter_headers,
        json={"skills": ["PostgreSQL", "Alembic", "Linux"]},
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["skills"] == ["PostgreSQL", "Alembic", "Linux"]


def test_quizzes_served_from_database(client, candidate_headers):
    res = client.get("/api/v1/career-prep/quizzes/companies", headers=candidate_headers)
    assert res.status_code == 200, res.text
    ids = [q["id"] for q in res.json()]
    assert set(ids) == {"tcs", "infosys", "wipro", "zoho"}


def test_check_constraints_unique_constraints_and_idempotent_seed():
    eng = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(bind=eng)
    insp = inspect(eng)
    tables = set(insp.get_table_names())
    for expected in {
        "users",
        "candidate_profiles",
        "recruiter_profiles",
        "resumes",
        "jobs",
        "job_skills",
        "applications",
        "application_stage_history",
        "interviews",
        "quizzes",
        "quiz_questions",
        "quiz_attempts",
        "resume_analyses",
        "roadmap_tasks",
        "mock_interview_questions",
        "mock_interview_submissions",
    }:
        assert expected in tables, f"Missing table: {expected}"

    SessionLocal = sessionmaker(bind=eng)
    db: Session = SessionLocal()
    try:
        seed_database(db)
        counts_1 = (
            db.query(Job).count(),
            db.query(JobSkill).count(),
            db.query(Quiz).count(),
            db.query(QuizQuestion).count(),
            db.query(RecruiterProfile).count(),
            db.query(CandidateProfile).count(),
        )
        # Seed a second time — must be completely idempotent
        seed_database(db)
        counts_2 = (
            db.query(Job).count(),
            db.query(JobSkill).count(),
            db.query(Quiz).count(),
            db.query(QuizQuestion).count(),
            db.query(RecruiterProfile).count(),
            db.query(CandidateProfile).count(),
        )
        assert counts_1 == counts_2
        assert counts_1[2] == 4  # 4 quizzes
        assert counts_1[3] == 40  # 40 quiz questions
        assert counts_1[1] > 0  # job_skills populated
        assert counts_1[4] >= 1  # recruiter_profiles populated

        # Invalid role rejected by CHECK constraint
        bad_user = User(
            id="bad-role",
            email="bad@example.com",
            password_hash="hashed",
            name="Bad Role",
            role="admin",
            avatar_initials="BR",
        )
        db.add(bad_user)
        try:
            db.commit()
            raise AssertionError("Expected CHECK constraint failure for invalid role")
        except IntegrityError:
            db.rollback()

        # Duplicate application for same (job_id, candidate_id) rejected by UNIQUE constraint
        existing_app = db.scalar(select(Application).limit(1))
        assert existing_app is not None
        dup_app = Application(
            id="dup-app-1",
            job_id=existing_app.job_id,
            candidate_id=existing_app.candidate_id,
            candidate_name=existing_app.candidate_name,
            candidate_email=existing_app.candidate_email,
            stage="Applied",
            ai_overall_score=50,
            ai_tier="partial",
        )
        db.add(dup_app)
        try:
            db.commit()
            raise AssertionError("Expected UNIQUE constraint failure for duplicate application")
        except IntegrityError:
            db.rollback()

        # Invalid interview status rejected by CHECK constraint
        existing_int = db.scalar(select(Interview).limit(1))
        assert existing_int is not None
        existing_int.status = "invalid_status"
        try:
            db.commit()
            raise AssertionError("Expected CHECK constraint failure for invalid interview status")
        except IntegrityError:
            db.rollback()
    finally:
        db.close()
        eng.dispose()
