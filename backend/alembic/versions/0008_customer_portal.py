"""customer portal: portal account fields on customers, csat fields on tickets

Revision ID: 0008
Revises: 0007
Create Date: 2026-08-25

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0008"
down_revision: Union[str, None] = "0007"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("customers", sa.Column("portal_password_hash", sa.String(length=255), nullable=True))
    op.add_column(
        "customers", sa.Column("portal_account_created_at", sa.DateTime(timezone=True), nullable=True)
    )

    op.add_column("tickets", sa.Column("csat_rating", sa.SmallInteger(), nullable=True))
    op.add_column("tickets", sa.Column("csat_comment", sa.Text(), nullable=True))
    op.add_column("tickets", sa.Column("csat_submitted_at", sa.DateTime(timezone=True), nullable=True))
    op.create_check_constraint(
        "ck_tickets_csat_rating_range",
        "tickets",
        "csat_rating IS NULL OR csat_rating BETWEEN 1 AND 5",
    )


def downgrade() -> None:
    op.drop_constraint("ck_tickets_csat_rating_range", "tickets", type_="check")
    op.drop_column("tickets", "csat_submitted_at")
    op.drop_column("tickets", "csat_comment")
    op.drop_column("tickets", "csat_rating")

    op.drop_column("customers", "portal_account_created_at")
    op.drop_column("customers", "portal_password_hash")
