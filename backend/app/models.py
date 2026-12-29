from datetime import datetime, timezone
import uuid

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

# Uses JSONB on PostgreSQL and standard JSON on SQLite for seamless migrations & tests
JsonType = JSON().with_variant(JSONB(), "postgresql")


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_id(prefix: str = "") -> str:
    uid = str(uuid.uuid4())
    return f"{prefix}-{uid[:12]}" if prefix else uid


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("role IN ('candidate', 'recruiter')", name="ck_users_role"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: new_id("user"))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    role: Mapped[str] = mapped_column(String(20), index=True, nullable=False)  # candidate | recruiter
    title: Mapped[str] = mapped_column(String(160), default="", nullable=False)
    company: Mapped[str | None] = mapped_column(String(160), nullable=True)
    avatar_initials: Mapped[str] = mapped_column(String(4), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class Job(Base):
    __tablename__ = "jobs"
    __table_args__ = (
        CheckConstraint("salary_max >= salary_min", name="ck_jobs_salary_range"),
        CheckConstraint("status IN ('open', 'paused', 'closed')", name="ck_jobs_status"),
        CheckConstraint("work_mode IN ('remote', 'hybrid', 'onsite')", name="ck_jobs_work_mode"),
        CheckConstraint(
            "employment_type IN ('full-time', 'part-time', 'contract', 'internship')",
            name="ck_jobs_employment_type",
        ),
        CheckConstraint(
            "experience_level IN ('entry', 'mid', 'senior', 'lead')",
            name="ck_jobs_experience_level",
        ),
        Index("ix_jobs_status_dept", "status", "department"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: new_id("job"))
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    company: Mapped[str] = mapped_column(String(160), nullable=False)
    department: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    location: Mapped[str] = mapped_column(String(160), nullable=False)
    work_mode: Mapped[str] = mapped_column(String(20), nullable=False)  # remote | hybrid | onsite
    employment_type: Mapped[str] = mapped_column(String(30), nullable=False)
    experience_level: Mapped[str] = mapped_column(String(20), nullable=False)
    salary_min: Mapped[int] = mapped_column(Integer, nullable=False)
    salary_max: Mapped[int] = mapped_column(Integer, nullable=False)
    currency: Mapped[str] = mapped_column(String(8), default="USD", nullable=False)
    summary: Mapped[str] = mapped_column(String(320), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    responsibilities: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    requirements: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    nice_to_have: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    skills: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="open", index=True, nullable=False)
    posted_by: Mapped[str] = mapped_column(String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True)
    closing_date: Mapped[str | None] = mapped_column(String(32), nullable=True)
    posted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    applications: Mapped[list["Application"]] = relationship(
        back_populates="job", cascade="all, delete-orphan"
    )
    job_skills: Mapped[list["JobSkill"]] = relationship(
        back_populates="job", cascade="all, delete-orphan"
    )


class JobSkill(Base):
    __tablename__ = "job_skills"
    __table_args__ = (
        UniqueConstraint("job_id", "skill_name", name="uq_job_skills_job_skill"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: new_id("js"))
    job_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("jobs.id", ondelete="CASCADE"), index=True, nullable=False
    )
    skill_name: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    job: Mapped["Job"] = relationship(back_populates="job_skills")


class Resume(Base):
    __tablename__ = "resumes"
    __table_args__ = (
        CheckConstraint("file_size_bytes <= 5242880", name="ck_resumes_max_size"),
        CheckConstraint("file_type IN ('pdf', 'docx')", name="ck_resumes_file_type"),
        CheckConstraint("parse_status IN ('uploaded', 'parsed', 'failed')", name="ck_resumes_parse_status"),
        Index("ix_resumes_candidate_primary", "candidate_id", "is_primary"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: new_id("res"))
    candidate_id: Mapped[str] = mapped_column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    original_file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    file_type: Mapped[str] = mapped_column(String(10), nullable=False)  # pdf | docx
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    extracted_text: Mapped[str] = mapped_column(Text, default="", nullable=False)
    parsed_summary: Mapped[str] = mapped_column(Text, default="", nullable=False)
    extracted_skills: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    is_primary: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    parse_status: Mapped[str] = mapped_column(String(20), default="parsed", nullable=False)
    uploaded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class CandidateProfile(Base):
    __tablename__ = "candidate_profiles"
    __table_args__ = (
        CheckConstraint("preferred_work_mode IN ('remote', 'hybrid', 'onsite')", name="ck_candidate_profiles_work_mode"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: new_id("prof"))
    user_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True, nullable=False
    )
    phone: Mapped[str] = mapped_column(String(40), default="", nullable=False)
    location: Mapped[str] = mapped_column(String(160), default="Remote", nullable=False)
    headline: Mapped[str] = mapped_column(String(200), default="", nullable=False)
    summary: Mapped[str] = mapped_column(Text, default="", nullable=False)
    years_experience: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    skills: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    preferred_work_mode: Mapped[str] = mapped_column(String(20), default="remote", nullable=False)
    expected_salary: Mapped[int | None] = mapped_column(Integer, nullable=True)
    portfolio_url: Mapped[str | None] = mapped_column(String(300), nullable=True)
    linkedin_url: Mapped[str | None] = mapped_column(String(300), nullable=True)
    github_url: Mapped[str | None] = mapped_column(String(300), nullable=True)
    experience: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    education: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    active_resume_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("resumes.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class RecruiterProfile(Base):
    __tablename__ = "recruiter_profiles"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: new_id("rprof"))
    user_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("users.id", ondelete="CASCADE"), unique=True, index=True, nullable=False
    )
    company_name: Mapped[str] = mapped_column(String(160), default="", nullable=False)
    title: Mapped[str] = mapped_column(String(160), default="", nullable=False)
    phone: Mapped[str] = mapped_column(String(40), default="", nullable=False)
    website_url: Mapped[str | None] = mapped_column(String(300), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class Application(Base):
    __tablename__ = "applications"
    __table_args__ = (
        UniqueConstraint("job_id", "candidate_id", name="uq_applications_job_candidate"),
        CheckConstraint(
            "stage IN ('Applied', 'Screening', 'Interview', 'Offer', 'Rejected')",
            name="ck_applications_stage",
        ),
        CheckConstraint("ai_tier IN ('strong', 'good', 'partial')", name="ck_applications_ai_tier"),
        Index("ix_applications_job_score", "job_id", "ai_overall_score"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: new_id("app"))
    job_id: Mapped[str] = mapped_column(String(64), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False)
    candidate_id: Mapped[str] = mapped_column(String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    candidate_name: Mapped[str] = mapped_column(String(120), nullable=False)
    candidate_email: Mapped[str] = mapped_column(String(255), nullable=False)
    candidate_headline: Mapped[str] = mapped_column(String(200), default="", nullable=False)
    candidate_location: Mapped[str] = mapped_column(String(160), default="Remote", nullable=False)
    years_experience: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    resume_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("resumes.id", ondelete="SET NULL"), nullable=True
    )
    resume_file_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    cover_note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    portfolio_url: Mapped[str | None] = mapped_column(String(300), nullable=True)
    stage: Mapped[str] = mapped_column(String(30), default="Applied", index=True, nullable=False)
    ai_overall_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    ai_tier: Mapped[str] = mapped_column(String(20), default="partial", nullable=False)
    ai_match_json: Mapped[dict] = mapped_column(JsonType, default=dict, nullable=False)
    decision_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    decided_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    applied_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    job: Mapped["Job"] = relationship(back_populates="applications")
    stage_history: Mapped[list["ApplicationStageHistory"]] = relationship(
        back_populates="application",
        cascade="all, delete-orphan",
        order_by="ApplicationStageHistory.created_at",
    )
    recruiter_notes: Mapped[list["RecruiterNote"]] = relationship(
        back_populates="application",
        cascade="all, delete-orphan",
        order_by="RecruiterNote.created_at.desc()",
    )


class ApplicationStageHistory(Base):
    __tablename__ = "application_stage_history"
    __table_args__ = (
        CheckConstraint(
            "stage IN ('Applied', 'Screening', 'Interview', 'Offer', 'Rejected')",
            name="ck_app_stage_history_stage",
        ),
        CheckConstraint("actor_role IN ('candidate', 'recruiter')", name="ck_app_stage_history_actor_role"),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: new_id("ev"))
    application_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("applications.id", ondelete="CASCADE"), index=True, nullable=False
    )
    stage: Mapped[str] = mapped_column(String(30), nullable=False)
    actor_id: Mapped[str | None] = mapped_column(String(64), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    actor_name: Mapped[str] = mapped_column(String(120), nullable=False)
    actor_role: Mapped[str] = mapped_column(String(20), nullable=False)
    note: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    application: Mapped["Application"] = relationship(back_populates="stage_history")


class RecruiterNote(Base):
    __tablename__ = "recruiter_notes"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: new_id("rn"))
    application_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("applications.id", ondelete="CASCADE"), index=True, nullable=False
    )
    author_id: Mapped[str | None] = mapped_column(String(64), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    author_name: Mapped[str] = mapped_column(String(120), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    application: Mapped["Application"] = relationship(back_populates="recruiter_notes")


class Interview(Base):
    __tablename__ = "interviews"
    __table_args__ = (
        CheckConstraint("format IN ('video', 'phone', 'onsite')", name="ck_interviews_format"),
        CheckConstraint(
            "status IN ('scheduled', 'confirmed', 'reschedule_requested', 'completed', 'cancelled')",
            name="ck_interviews_status",
        ),
    )

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: new_id("int"))
    application_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("applications.id", ondelete="CASCADE"), index=True, nullable=False
    )
    job_id: Mapped[str] = mapped_column(String(64), ForeignKey("jobs.id", ondelete="CASCADE"), index=True, nullable=False)
    job_title: Mapped[str] = mapped_column(String(180), nullable=False)
    company: Mapped[str] = mapped_column(String(160), nullable=False)
    candidate_id: Mapped[str] = mapped_column(String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    candidate_name: Mapped[str] = mapped_column(String(120), nullable=False)
    candidate_email: Mapped[str] = mapped_column(String(255), nullable=False)
    interviewer_name: Mapped[str] = mapped_column(String(120), nullable=False)
    interviewer_title: Mapped[str] = mapped_column(String(160), nullable=False)
    scheduled_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True, nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    format: Mapped[str] = mapped_column(String(20), nullable=False)  # video | phone | onsite
    location_or_link: Mapped[str] = mapped_column(String(300), default="", nullable=False)
    meeting_link: Mapped[str | None] = mapped_column(String(300), nullable=True)
    round_name: Mapped[str] = mapped_column(String(160), nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="scheduled", nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    candidate_response_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


# ---------------- Private Career Prep Tables ----------------

class Quiz(Base):
    __tablename__ = "quizzes"

    id: Mapped[str] = mapped_column(String(20), primary_key=True)  # tcs | infosys | wipro | zoho
    name: Mapped[str] = mapped_column(String(60), nullable=False)
    full_name: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    question_count: Mapped[int] = mapped_column(Integer, nullable=False)
    sections: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class QuizQuestion(Base):
    __tablename__ = "quiz_questions"
    __table_args__ = (
        CheckConstraint(
            "section IN ('Aptitude', 'Reasoning', 'Verbal', 'Technical')",
            name="ck_quiz_questions_section",
        ),
    )

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    company_id: Mapped[str] = mapped_column(
        String(20), ForeignKey("quizzes.id", ondelete="CASCADE"), index=True, nullable=False
    )  # tcs | infosys | wipro | zoho
    section: Mapped[str] = mapped_column(String(20), nullable=False)  # Aptitude | Reasoning | Verbal | Technical
    topic: Mapped[str] = mapped_column(String(120), nullable=False)
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    options: Mapped[list] = mapped_column(JsonType, nullable=False)
    # Server-only answer key — never returned by /start
    correct_index: Mapped[int] = mapped_column(Integer, nullable=False)
    explanation: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: new_id("quiz"))
    candidate_id: Mapped[str] = mapped_column(String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    company_id: Mapped[str] = mapped_column(
        String(20), ForeignKey("quizzes.id", ondelete="CASCADE"), index=True, nullable=False
    )
    company_name: Mapped[str] = mapped_column(String(60), nullable=False)
    auto_submitted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    total_questions: Mapped[int] = mapped_column(Integer, nullable=False)
    answered_count: Mapped[int] = mapped_column(Integer, nullable=False)
    correct_count: Mapped[int] = mapped_column(Integer, nullable=False)
    score_percent: Mapped[int] = mapped_column(Integer, nullable=False)
    section_scores: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    weak_topics: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    review: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    submitted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class ResumeAnalysis(Base):
    __tablename__ = "resume_analyses"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: new_id("ana"))
    candidate_id: Mapped[str] = mapped_column(String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    target_role: Mapped[str] = mapped_column(String(160), nullable=False)
    overall_score: Mapped[int] = mapped_column(Integer, nullable=False)
    matched_keywords: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    missing_keywords: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    section_feedback: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    rewrites: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    safety_notice: Mapped[str] = mapped_column(Text, nullable=False)
    analyzed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class RoadmapTask(Base):
    __tablename__ = "roadmap_tasks"

    id: Mapped[str] = mapped_column(String(80), primary_key=True, default=lambda: new_id("rm"))
    candidate_id: Mapped[str] = mapped_column(String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    week: Mapped[int] = mapped_column(Integer, nullable=False)
    skill: Mapped[str] = mapped_column(String(100), nullable=False)
    title: Mapped[str] = mapped_column(String(280), nullable=False)
    resource_hint: Mapped[str] = mapped_column(String(200), default="", nullable=False)
    completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    estimated_hours: Mapped[int] = mapped_column(Integer, default=2, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class MockInterviewQuestion(Base):
    __tablename__ = "mock_interview_questions"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    category: Mapped[str] = mapped_column(String(40), nullable=False)
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    # Server-only until answer submission
    key_points: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    sample_strong_answer: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class MockInterviewSubmission(Base):
    __tablename__ = "mock_interview_submissions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: new_id("mock"))
    candidate_id: Mapped[str] = mapped_column(String(64), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    question_id: Mapped[str] = mapped_column(
        String(32), ForeignKey("mock_interview_questions.id", ondelete="CASCADE"), nullable=False
    )
    category: Mapped[str] = mapped_column(String(40), nullable=False)
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    answer: Mapped[str] = mapped_column(Text, nullable=False)
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    strengths: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    improvements: Mapped[list] = mapped_column(JsonType, default=list, nullable=False)
    better_answer: Mapped[str] = mapped_column(Text, nullable=False)
    submitted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )
