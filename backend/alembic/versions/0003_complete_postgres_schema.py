"""Add recruiter_profiles, job_skills, quizzes, CHECK constraints, FKs, and UTC timestamps

Revision ID: 0003_complete_postgres_schema
Revises: 0002_interview_meeting_link
Create Date: 2026-12-29

Strictly additive migration: never drops or resets existing tables or rows.
"""
from datetime import datetime, timezone
import json
from typing import Sequence, Union
import uuid

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0003_complete_postgres_schema"
down_revision: Union[str, None] = "0002_interview_meeting_link"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

JsonType = sa.JSON().with_variant(postgresql.JSONB(), "postgresql")

QUIZ_SEED = [
    {
        "id": "tcs",
        "name": "TCS",
        "full_name": "TCS-Style Practice Set",
        "description": "Timed numerical, logical, verbal, and programming fundamentals modeled on typical IT campus assessments.",
        "duration_minutes": 15,
        "question_count": 10,
        "sections": ["Aptitude", "Reasoning", "Verbal", "Technical"],
    },
    {
        "id": "infosys",
        "name": "Infosys",
        "full_name": "Infosys-Style Practice Set",
        "description": "Analytical reasoning, quantitative word problems, reading precision, and SQL/OOP fundamentals.",
        "duration_minutes": 15,
        "question_count": 10,
        "sections": ["Aptitude", "Reasoning", "Verbal", "Technical"],
    },
    {
        "id": "wipro",
        "name": "Wipro",
        "full_name": "Wipro-Style Practice Set",
        "description": "Balanced speed drills covering ratios, seating/series logic, grammar usage, and core CS concepts.",
        "duration_minutes": 15,
        "question_count": 10,
        "sections": ["Aptitude", "Reasoning", "Verbal", "Technical"],
    },
    {
        "id": "zoho",
        "name": "Zoho",
        "full_name": "Zoho-Style Practice Set",
        "description": "Problem-solving oriented aptitude, tricky code output reasoning, clear writing, and data structure basics.",
        "duration_minutes": 18,
        "question_count": 10,
        "sections": ["Aptitude", "Reasoning", "Verbal", "Technical"],
    },
]


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _parse_dt(value, fallback: datetime) -> datetime:
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    if isinstance(value, str) and value.strip():
        try:
            dt = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))
            return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
        except ValueError:
            return fallback
    return fallback


def _new_id(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:12]}"


def _has_table(inspector: sa.Inspector, name: str) -> bool:
    return name in inspector.get_table_names()


def _column_names(inspector: sa.Inspector, table: str) -> set[str]:
    return {col["name"] for col in inspector.get_columns(table)}


def _add_timestamp_column(table: str, col_name: str, existing_cols: set[str]) -> None:
    if col_name not in existing_cols:
        with op.batch_alter_table(table) as batch_op:
            batch_op.add_column(
                sa.Column(
                    col_name,
                    sa.DateTime(timezone=True),
                    nullable=False,
                    server_default=sa.text("CURRENT_TIMESTAMP"),
                )
            )


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    now = _utcnow()

    # 1. Create genuinely missing tables
    if not _has_table(inspector, "recruiter_profiles"):
        op.create_table(
            "recruiter_profiles",
            sa.Column("id", sa.String(64), primary_key=True),
            sa.Column(
                "user_id",
                sa.String(64),
                sa.ForeignKey("users.id", ondelete="CASCADE"),
                nullable=False,
                unique=True,
            ),
            sa.Column("company_name", sa.String(160), nullable=False, server_default=""),
            sa.Column("title", sa.String(160), nullable=False, server_default=""),
            sa.Column("phone", sa.String(40), nullable=False, server_default=""),
            sa.Column("website_url", sa.String(300), nullable=True),
            sa.Column(
                "created_at",
                sa.DateTime(timezone=True),
                nullable=False,
                server_default=sa.text("CURRENT_TIMESTAMP"),
            ),
            sa.Column(
                "updated_at",
                sa.DateTime(timezone=True),
                nullable=False,
                server_default=sa.text("CURRENT_TIMESTAMP"),
            ),
        )
        op.create_index("ix_recruiter_profiles_user_id", "recruiter_profiles", ["user_id"], unique=True)

    if not _has_table(inspector, "job_skills"):
        op.create_table(
            "job_skills",
            sa.Column("id", sa.String(64), primary_key=True),
            sa.Column(
                "job_id",
                sa.String(64),
                sa.ForeignKey("jobs.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("skill_name", sa.String(120), nullable=False),
            sa.Column(
                "created_at",
                sa.DateTime(timezone=True),
                nullable=False,
                server_default=sa.text("CURRENT_TIMESTAMP"),
            ),
            sa.UniqueConstraint("job_id", "skill_name", name="uq_job_skills_job_skill"),
        )
        op.create_index("ix_job_skills_job_id", "job_skills", ["job_id"])
        op.create_index("ix_job_skills_skill_name", "job_skills", ["skill_name"])

    if not _has_table(inspector, "quizzes"):
        op.create_table(
            "quizzes",
            sa.Column("id", sa.String(20), primary_key=True),
            sa.Column("name", sa.String(60), nullable=False),
            sa.Column("full_name", sa.String(160), nullable=False),
            sa.Column("description", sa.Text(), nullable=False, server_default=""),
            sa.Column("duration_minutes", sa.Integer(), nullable=False),
            sa.Column("question_count", sa.Integer(), nullable=False),
            sa.Column("sections", JsonType, nullable=False),
            sa.Column(
                "created_at",
                sa.DateTime(timezone=True),
                nullable=False,
                server_default=sa.text("CURRENT_TIMESTAMP"),
            ),
            sa.Column(
                "updated_at",
                sa.DateTime(timezone=True),
                nullable=False,
                server_default=sa.text("CURRENT_TIMESTAMP"),
            ),
        )

    # 2. Non-destructive backfill for the 3 new tables
    quizzes_table = sa.table(
        "quizzes",
        sa.column("id", sa.String),
        sa.column("name", sa.String),
        sa.column("full_name", sa.String),
        sa.column("description", sa.Text),
        sa.column("duration_minutes", sa.Integer),
        sa.column("question_count", sa.Integer),
        sa.column("sections", JsonType),
        sa.column("created_at", sa.DateTime(timezone=True)),
        sa.column("updated_at", sa.DateTime(timezone=True)),
    )
    existing_quiz_ids = {
        row[0] for row in bind.execute(sa.text("SELECT id FROM quizzes")).fetchall()
    }
    for q in QUIZ_SEED:
        if q["id"] not in existing_quiz_ids:
            bind.execute(
                quizzes_table.insert().values(
                    id=q["id"],
                    name=q["name"],
                    full_name=q["full_name"],
                    description=q["description"],
                    duration_minutes=q["duration_minutes"],
                    question_count=q["question_count"],
                    sections=q["sections"],
                    created_at=now,
                    updated_at=now,
                )
            )

    existing_rec_profile_users = {
        row[0] for row in bind.execute(sa.text("SELECT user_id FROM recruiter_profiles")).fetchall()
    }
    recruiters = bind.execute(
        sa.text("SELECT id, company, title, created_at FROM users WHERE role = 'recruiter'")
    ).fetchall()
    rec_table = sa.table(
        "recruiter_profiles",
        sa.column("id", sa.String),
        sa.column("user_id", sa.String),
        sa.column("company_name", sa.String),
        sa.column("title", sa.String),
        sa.column("phone", sa.String),
        sa.column("website_url", sa.String),
        sa.column("created_at", sa.DateTime(timezone=True)),
        sa.column("updated_at", sa.DateTime(timezone=True)),
    )
    for rec_id, company, title, created_at in recruiters:
        if rec_id not in existing_rec_profile_users:
            ts = _parse_dt(created_at, now)
            bind.execute(
                rec_table.insert().values(
                    id=_new_id("rprof"),
                    user_id=rec_id,
                    company_name=company or "",
                    title=title or "",
                    phone="",
                    website_url=None,
                    created_at=ts,
                    updated_at=now,
                )
            )

    existing_job_skills = {
        (row[0], row[1].lower())
        for row in bind.execute(sa.text("SELECT job_id, skill_name FROM job_skills")).fetchall()
    }
    jobs = bind.execute(sa.text("SELECT id, skills, posted_at FROM jobs")).fetchall()
    js_table = sa.table(
        "job_skills",
        sa.column("id", sa.String),
        sa.column("job_id", sa.String),
        sa.column("skill_name", sa.String),
        sa.column("created_at", sa.DateTime(timezone=True)),
    )
    for job_id, raw_skills, posted_at in jobs:
        if isinstance(raw_skills, str):
            try:
                skills = json.loads(raw_skills)
            except json.JSONDecodeError:
                skills = []
        else:
            skills = raw_skills or []
        seen: set[str] = set()
        for skill in skills:
            cleaned = str(skill).strip()
            if not cleaned:
                continue
            key = cleaned.lower()
            if key in seen or (job_id, key) in existing_job_skills:
                continue
            seen.add(key)
            bind.execute(
                js_table.insert().values(
                    id=_new_id("js"),
                    job_id=job_id,
                    skill_name=cleaned[:120],
                    created_at=_parse_dt(posted_at, now),
                )
            )

    # 3. Add missing UTC timestamp columns (with server_default so existing rows stay intact)
    inspector = sa.inspect(bind)
    timestamp_additions = [
        ("candidate_profiles", ("created_at",)),
        ("resumes", ("updated_at",)),
        ("interviews", ("updated_at",)),
        ("quiz_questions", ("created_at", "updated_at")),
        ("quiz_attempts", ("updated_at",)),
        ("resume_analyses", ("updated_at",)),
        ("roadmap_tasks", ("created_at",)),
        ("mock_interview_questions", ("created_at", "updated_at")),
        ("mock_interview_submissions", ("updated_at",)),
    ]
    for table_name, cols in timestamp_additions:
        existing_cols = _column_names(inspector, table_name)
        for col in cols:
            _add_timestamp_column(table_name, col, existing_cols)

    # 4. Add FK constraints from quiz_questions / quiz_attempts -> quizzes.id
    with op.batch_alter_table("quiz_questions") as batch_op:
        batch_op.create_foreign_key(
            "fk_quiz_questions_company_id",
            "quizzes",
            ["company_id"],
            ["id"],
            ondelete="CASCADE",
        )
        batch_op.create_check_constraint(
            "ck_quiz_questions_section",
            "section IN ('Aptitude', 'Reasoning', 'Verbal', 'Technical')",
        )

    with op.batch_alter_table("quiz_attempts") as batch_op:
        batch_op.create_foreign_key(
            "fk_quiz_attempts_company_id",
            "quizzes",
            ["company_id"],
            ["id"],
            ondelete="CASCADE",
        )
        batch_op.create_index("ix_quiz_attempts_company_id", ["company_id"])

    # 5. Add CHECK constraints for allowed roles & statuses
    with op.batch_alter_table("users") as batch_op:
        batch_op.create_check_constraint("ck_users_role", "role IN ('candidate', 'recruiter')")

    with op.batch_alter_table("candidate_profiles") as batch_op:
        batch_op.create_check_constraint(
            "ck_candidate_profiles_work_mode",
            "preferred_work_mode IN ('remote', 'hybrid', 'onsite')",
        )

    with op.batch_alter_table("resumes") as batch_op:
        batch_op.create_check_constraint("ck_resumes_file_type", "file_type IN ('pdf', 'docx')")
        batch_op.create_check_constraint(
            "ck_resumes_parse_status", "parse_status IN ('uploaded', 'parsed', 'failed')"
        )

    with op.batch_alter_table("jobs") as batch_op:
        batch_op.create_check_constraint("ck_jobs_status", "status IN ('open', 'paused', 'closed')")
        batch_op.create_check_constraint(
            "ck_jobs_work_mode", "work_mode IN ('remote', 'hybrid', 'onsite')"
        )
        batch_op.create_check_constraint(
            "ck_jobs_employment_type",
            "employment_type IN ('full-time', 'part-time', 'contract', 'internship')",
        )
        batch_op.create_check_constraint(
            "ck_jobs_experience_level",
            "experience_level IN ('entry', 'mid', 'senior', 'lead')",
        )

    with op.batch_alter_table("applications") as batch_op:
        batch_op.create_check_constraint(
            "ck_applications_stage",
            "stage IN ('Applied', 'Screening', 'Interview', 'Offer', 'Rejected')",
        )
        batch_op.create_check_constraint(
            "ck_applications_ai_tier", "ai_tier IN ('strong', 'good', 'partial')"
        )

    with op.batch_alter_table("application_stage_history") as batch_op:
        batch_op.create_check_constraint(
            "ck_app_stage_history_stage",
            "stage IN ('Applied', 'Screening', 'Interview', 'Offer', 'Rejected')",
        )
        batch_op.create_check_constraint(
            "ck_app_stage_history_actor_role", "actor_role IN ('candidate', 'recruiter')"
        )

    with op.batch_alter_table("interviews") as batch_op:
        batch_op.create_check_constraint(
            "ck_interviews_format", "format IN ('video', 'phone', 'onsite')"
        )
        batch_op.create_check_constraint(
            "ck_interviews_status",
            "status IN ('scheduled', 'confirmed', 'reschedule_requested', 'completed', 'cancelled')",
        )


def downgrade() -> None:
    with op.batch_alter_table("interviews") as batch_op:
        batch_op.drop_constraint("ck_interviews_status", type_="check")
        batch_op.drop_constraint("ck_interviews_format", type_="check")
        batch_op.drop_column("updated_at")

    with op.batch_alter_table("application_stage_history") as batch_op:
        batch_op.drop_constraint("ck_app_stage_history_actor_role", type_="check")
        batch_op.drop_constraint("ck_app_stage_history_stage", type_="check")

    with op.batch_alter_table("applications") as batch_op:
        batch_op.drop_constraint("ck_applications_ai_tier", type_="check")
        batch_op.drop_constraint("ck_applications_stage", type_="check")

    with op.batch_alter_table("jobs") as batch_op:
        batch_op.drop_constraint("ck_jobs_experience_level", type_="check")
        batch_op.drop_constraint("ck_jobs_employment_type", type_="check")
        batch_op.drop_constraint("ck_jobs_work_mode", type_="check")
        batch_op.drop_constraint("ck_jobs_status", type_="check")

    with op.batch_alter_table("resumes") as batch_op:
        batch_op.drop_constraint("ck_resumes_parse_status", type_="check")
        batch_op.drop_constraint("ck_resumes_file_type", type_="check")
        batch_op.drop_column("updated_at")

    with op.batch_alter_table("candidate_profiles") as batch_op:
        batch_op.drop_constraint("ck_candidate_profiles_work_mode", type_="check")
        batch_op.drop_column("created_at")

    with op.batch_alter_table("users") as batch_op:
        batch_op.drop_constraint("ck_users_role", type_="check")

    with op.batch_alter_table("mock_interview_submissions") as batch_op:
        batch_op.drop_column("updated_at")

    with op.batch_alter_table("mock_interview_questions") as batch_op:
        batch_op.drop_column("updated_at")
        batch_op.drop_column("created_at")

    with op.batch_alter_table("roadmap_tasks") as batch_op:
        batch_op.drop_column("created_at")

    with op.batch_alter_table("resume_analyses") as batch_op:
        batch_op.drop_column("updated_at")

    with op.batch_alter_table("quiz_attempts") as batch_op:
        batch_op.drop_index("ix_quiz_attempts_company_id")
        batch_op.drop_constraint("fk_quiz_attempts_company_id", type_="foreignkey")
        batch_op.drop_column("updated_at")

    with op.batch_alter_table("quiz_questions") as batch_op:
        batch_op.drop_constraint("ck_quiz_questions_section", type_="check")
        batch_op.drop_constraint("fk_quiz_questions_company_id", type_="foreignkey")
        batch_op.drop_column("updated_at")
        batch_op.drop_column("created_at")

    op.drop_table("quizzes")
    op.drop_index("ix_job_skills_skill_name", table_name="job_skills")
    op.drop_index("ix_job_skills_job_id", table_name="job_skills")
    op.drop_table("job_skills")
    op.drop_index("ix_recruiter_profiles_user_id", table_name="recruiter_profiles")
    op.drop_table("recruiter_profiles")
