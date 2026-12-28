"""Initial HireSense AI schema (14 tables)

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-28
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

json_type = sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql")


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("email", sa.String(255), nullable=False, unique=True),
        sa.Column("password_hash", sa.Text(), nullable=False),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("role", sa.String(20), nullable=False),
        sa.Column("title", sa.String(160), nullable=False, server_default=""),
        sa.Column("company", sa.String(160), nullable=True),
        sa.Column("avatar_initials", sa.String(4), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_users_email", "users", ["email"])
    op.create_index("ix_users_role", "users", ["role"])

    op.create_table(
        "jobs",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("title", sa.String(180), nullable=False),
        sa.Column("company", sa.String(160), nullable=False),
        sa.Column("department", sa.String(100), nullable=False),
        sa.Column("location", sa.String(160), nullable=False),
        sa.Column("work_mode", sa.String(20), nullable=False),
        sa.Column("employment_type", sa.String(30), nullable=False),
        sa.Column("experience_level", sa.String(20), nullable=False),
        sa.Column("salary_min", sa.Integer(), nullable=False),
        sa.Column("salary_max", sa.Integer(), nullable=False),
        sa.Column("currency", sa.String(8), nullable=False, server_default="USD"),
        sa.Column("summary", sa.String(320), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("responsibilities", json_type, nullable=False),
        sa.Column("requirements", json_type, nullable=False),
        sa.Column("nice_to_have", json_type, nullable=False),
        sa.Column("skills", json_type, nullable=False),
        sa.Column("status", sa.String(20), nullable=False, server_default="open"),
        sa.Column("posted_by", sa.String(64), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("closing_date", sa.String(32), nullable=True),
        sa.Column("posted_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("salary_max >= salary_min", name="ck_jobs_salary_range"),
    )
    op.create_index("ix_jobs_status_dept", "jobs", ["status", "department"])
    op.create_index("ix_jobs_posted_by", "jobs", ["posted_by"])

    op.create_table(
        "resumes",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("candidate_id", sa.String(64), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("original_file_name", sa.String(255), nullable=False),
        sa.Column("stored_file_name", sa.String(255), nullable=False),
        sa.Column("file_type", sa.String(10), nullable=False),
        sa.Column("file_size_bytes", sa.Integer(), nullable=False),
        sa.Column("extracted_text", sa.Text(), nullable=False, server_default=""),
        sa.Column("parsed_summary", sa.Text(), nullable=False, server_default=""),
        sa.Column("extracted_skills", json_type, nullable=False),
        sa.Column("is_primary", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("parse_status", sa.String(20), nullable=False, server_default="parsed"),
        sa.Column("uploaded_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("file_size_bytes <= 5242880", name="ck_resumes_max_size"),
    )
    op.create_index("ix_resumes_candidate_primary", "resumes", ["candidate_id", "is_primary"])

    op.create_table(
        "candidate_profiles",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("user_id", sa.String(64), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True),
        sa.Column("phone", sa.String(40), nullable=False, server_default=""),
        sa.Column("location", sa.String(160), nullable=False, server_default="Remote"),
        sa.Column("headline", sa.String(200), nullable=False, server_default=""),
        sa.Column("summary", sa.Text(), nullable=False, server_default=""),
        sa.Column("years_experience", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("skills", json_type, nullable=False),
        sa.Column("preferred_work_mode", sa.String(20), nullable=False, server_default="remote"),
        sa.Column("expected_salary", sa.Integer(), nullable=True),
        sa.Column("portfolio_url", sa.String(300), nullable=True),
        sa.Column("linkedin_url", sa.String(300), nullable=True),
        sa.Column("github_url", sa.String(300), nullable=True),
        sa.Column("experience", json_type, nullable=False),
        sa.Column("education", json_type, nullable=False),
        sa.Column("active_resume_id", sa.String(64), sa.ForeignKey("resumes.id", ondelete="SET NULL"), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "applications",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("job_id", sa.String(64), sa.ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False),
        sa.Column("candidate_id", sa.String(64), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("candidate_name", sa.String(120), nullable=False),
        sa.Column("candidate_email", sa.String(255), nullable=False),
        sa.Column("candidate_headline", sa.String(200), nullable=False, server_default=""),
        sa.Column("candidate_location", sa.String(160), nullable=False, server_default="Remote"),
        sa.Column("years_experience", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("resume_id", sa.String(64), sa.ForeignKey("resumes.id", ondelete="SET NULL"), nullable=True),
        sa.Column("resume_file_name", sa.String(255), nullable=True),
        sa.Column("cover_note", sa.Text(), nullable=False, server_default=""),
        sa.Column("portfolio_url", sa.String(300), nullable=True),
        sa.Column("stage", sa.String(30), nullable=False, server_default="Applied"),
        sa.Column("ai_overall_score", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("ai_tier", sa.String(20), nullable=False, server_default="partial"),
        sa.Column("ai_match_json", json_type, nullable=False),
        sa.Column("decision_note", sa.Text(), nullable=True),
        sa.Column("decided_by", sa.String(120), nullable=True),
        sa.Column("decided_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("applied_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("job_id", "candidate_id", name="uq_applications_job_candidate"),
    )
    op.create_index("ix_applications_job_score", "applications", ["job_id", "ai_overall_score"])
    op.create_index("ix_applications_candidate", "applications", ["candidate_id"])
    op.create_index("ix_applications_stage", "applications", ["stage"])

    op.create_table(
        "application_stage_history",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("application_id", sa.String(64), sa.ForeignKey("applications.id", ondelete="CASCADE"), nullable=False),
        sa.Column("stage", sa.String(30), nullable=False),
        sa.Column("actor_id", sa.String(64), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("actor_name", sa.String(120), nullable=False),
        sa.Column("actor_role", sa.String(20), nullable=False),
        sa.Column("note", sa.Text(), nullable=False, server_default=""),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "recruiter_notes",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("application_id", sa.String(64), sa.ForeignKey("applications.id", ondelete="CASCADE"), nullable=False),
        sa.Column("author_id", sa.String(64), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("author_name", sa.String(120), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "interviews",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("application_id", sa.String(64), sa.ForeignKey("applications.id", ondelete="CASCADE"), nullable=False),
        sa.Column("job_id", sa.String(64), sa.ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False),
        sa.Column("job_title", sa.String(180), nullable=False),
        sa.Column("company", sa.String(160), nullable=False),
        sa.Column("candidate_id", sa.String(64), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("candidate_name", sa.String(120), nullable=False),
        sa.Column("candidate_email", sa.String(255), nullable=False),
        sa.Column("interviewer_name", sa.String(120), nullable=False),
        sa.Column("interviewer_title", sa.String(160), nullable=False),
        sa.Column("scheduled_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("duration_minutes", sa.Integer(), nullable=False),
        sa.Column("format", sa.String(20), nullable=False),
        sa.Column("location_or_link", sa.String(300), nullable=False),
        sa.Column("round_name", sa.String(160), nullable=False),
        sa.Column("status", sa.String(30), nullable=False, server_default="scheduled"),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("candidate_response_note", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "quiz_questions",
        sa.Column("id", sa.String(32), primary_key=True),
        sa.Column("company_id", sa.String(20), nullable=False),
        sa.Column("section", sa.String(20), nullable=False),
        sa.Column("topic", sa.String(120), nullable=False),
        sa.Column("prompt", sa.Text(), nullable=False),
        sa.Column("options", json_type, nullable=False),
        sa.Column("correct_index", sa.Integer(), nullable=False),
        sa.Column("explanation", sa.Text(), nullable=False),
    )
    op.create_index("ix_quiz_questions_company", "quiz_questions", ["company_id"])

    op.create_table(
        "quiz_attempts",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("candidate_id", sa.String(64), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("company_id", sa.String(20), nullable=False),
        sa.Column("company_name", sa.String(60), nullable=False),
        sa.Column("auto_submitted", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("total_questions", sa.Integer(), nullable=False),
        sa.Column("answered_count", sa.Integer(), nullable=False),
        sa.Column("correct_count", sa.Integer(), nullable=False),
        sa.Column("score_percent", sa.Integer(), nullable=False),
        sa.Column("section_scores", json_type, nullable=False),
        sa.Column("weak_topics", json_type, nullable=False),
        sa.Column("review", json_type, nullable=False),
        sa.Column("submitted_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "resume_analyses",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("candidate_id", sa.String(64), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("target_role", sa.String(160), nullable=False),
        sa.Column("overall_score", sa.Integer(), nullable=False),
        sa.Column("matched_keywords", json_type, nullable=False),
        sa.Column("missing_keywords", json_type, nullable=False),
        sa.Column("section_feedback", json_type, nullable=False),
        sa.Column("rewrites", json_type, nullable=False),
        sa.Column("safety_notice", sa.Text(), nullable=False),
        sa.Column("analyzed_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "roadmap_tasks",
        sa.Column("id", sa.String(80), primary_key=True),
        sa.Column("candidate_id", sa.String(64), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("week", sa.Integer(), nullable=False),
        sa.Column("skill", sa.String(100), nullable=False),
        sa.Column("title", sa.String(280), nullable=False),
        sa.Column("resource_hint", sa.String(200), nullable=False, server_default=""),
        sa.Column("completed", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("estimated_hours", sa.Integer(), nullable=False, server_default="2"),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "mock_interview_questions",
        sa.Column("id", sa.String(32), primary_key=True),
        sa.Column("category", sa.String(40), nullable=False),
        sa.Column("prompt", sa.Text(), nullable=False),
        sa.Column("key_points", json_type, nullable=False),
        sa.Column("sample_strong_answer", sa.Text(), nullable=False),
    )

    op.create_table(
        "mock_interview_submissions",
        sa.Column("id", sa.String(64), primary_key=True),
        sa.Column("candidate_id", sa.String(64), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("question_id", sa.String(32), sa.ForeignKey("mock_interview_questions.id", ondelete="CASCADE"), nullable=False),
        sa.Column("category", sa.String(40), nullable=False),
        sa.Column("prompt", sa.Text(), nullable=False),
        sa.Column("answer", sa.Text(), nullable=False),
        sa.Column("score", sa.Integer(), nullable=False),
        sa.Column("strengths", json_type, nullable=False),
        sa.Column("improvements", json_type, nullable=False),
        sa.Column("better_answer", sa.Text(), nullable=False),
        sa.Column("submitted_at", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade() -> None:
    for table in [
        "mock_interview_submissions",
        "mock_interview_questions",
        "roadmap_tasks",
        "resume_analyses",
        "quiz_attempts",
        "quiz_questions",
        "interviews",
        "recruiter_notes",
        "application_stage_history",
        "applications",
        "candidate_profiles",
        "resumes",
        "jobs",
        "users",
    ]:
        op.drop_table(table)
