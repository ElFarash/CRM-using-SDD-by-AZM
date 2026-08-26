"""sla automation: sla_policies, notifications, ticket/department SLA columns

Revision ID: 0006
Revises: 0005
Create Date: 2026-08-25

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0006"
down_revision: Union[str, None] = "0005"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# code -> (response_minutes, resolution_minutes)
DEFAULT_POLICY_MINUTES = {
    "LOW": (480, 2880),
    "MEDIUM": (240, 1440),
    "HIGH": (60, 480),
    "URGENT": (15, 120),
}


def upgrade() -> None:
    op.create_table(
        "sla_policies",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("priority_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("ticket_priorities.id"), nullable=False),
        sa.Column("category_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("ticket_categories.id"), nullable=True),
        sa.Column("response_minutes", sa.Integer(), nullable=False),
        sa.Column("resolution_minutes", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("priority_id", "category_id", name="uq_sla_policies_priority_category"),
    )

    op.create_table(
        "notifications",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("recipient_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("type", sa.String(length=20), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("ticket_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tickets.id"), nullable=True),
        sa.Column("is_read", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )

    op.add_column("tickets", sa.Column("response_due_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("tickets", sa.Column("resolution_due_at", sa.DateTime(timezone=True), nullable=True))

    op.add_column(
        "departments",
        sa.Column(
            "last_round_robin_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id"),
            nullable=True,
        ),
    )

    # Seed a default policy per priority (category_id NULL = applies to all categories).
    connection = op.get_bind()
    priorities = connection.execute(sa.text("SELECT id, code FROM ticket_priorities")).fetchall()
    for priority_id, code in priorities:
        minutes = DEFAULT_POLICY_MINUTES.get(code)
        if not minutes:
            continue
        response_minutes, resolution_minutes = minutes
        connection.execute(
            sa.text(
                """
                INSERT INTO sla_policies (id, priority_id, category_id, response_minutes, resolution_minutes, created_at)
                VALUES (gen_random_uuid(), :priority_id, NULL, :response_minutes, :resolution_minutes, now())
                """
            ),
            {
                "priority_id": priority_id,
                "response_minutes": response_minutes,
                "resolution_minutes": resolution_minutes,
            },
        )


def downgrade() -> None:
    op.drop_column("departments", "last_round_robin_user_id")
    op.drop_column("tickets", "resolution_due_at")
    op.drop_column("tickets", "response_due_at")
    op.drop_table("notifications")
    op.drop_table("sla_policies")
