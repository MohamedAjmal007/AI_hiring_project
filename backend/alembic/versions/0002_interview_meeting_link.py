"""Add meeting_link column to interviews and clear placeholder links

Revision ID: 0002_interview_meeting_link
Revises: 0001_initial_schema
Create Date: 2026-12-28
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0002_interview_meeting_link"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("interviews") as batch_op:
        batch_op.add_column(sa.Column("meeting_link", sa.String(300), nullable=True))

    # Clear placeholder meet.hiresense.ai URLs without deleting any existing interviews
    op.execute(
        sa.text(
            "UPDATE interviews SET location_or_link = '', meeting_link = NULL "
            "WHERE location_or_link LIKE '%meet.hiresense.ai%'"
        )
    )


def downgrade() -> None:
    with op.batch_alter_table("interviews") as batch_op:
        batch_op.drop_column("meeting_link")
