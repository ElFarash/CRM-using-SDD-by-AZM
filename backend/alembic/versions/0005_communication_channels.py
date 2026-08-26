"""communication channels: channel_messages, seed system user

Revision ID: 0005
Revises: 0004
Create Date: 2026-08-25

"""
import uuid
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0005"
down_revision: Union[str, None] = "0004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

SYSTEM_USER_EMAIL = "system@internal.local"


def upgrade() -> None:
    op.create_table(
        "channel_messages",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("ticket_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tickets.id"), nullable=False),
        sa.Column("channel_type", sa.String(length=20), nullable=False),
        sa.Column("direction", sa.String(length=10), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("sender_identifier", sa.String(length=255), nullable=True),
        sa.Column("external_message_id", sa.String(length=500), nullable=True),
        sa.Column("delivery_status", sa.String(length=20), nullable=False),
        sa.Column("actor_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint(
            "channel_type", "external_message_id", name="uq_channel_messages_channel_external_id"
        ),
    )

    # Seed a system/service user used as the actor for automated channel-triggered
    # actions (ticket creation, reopening) — see data-model.md. Not meant to log in:
    # is_active=False and the password hash is a random, unrecoverable value.
    from passlib.context import CryptContext

    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    system_user_id = uuid.uuid4()
    users = sa.table(
        "users",
        sa.column("id", postgresql.UUID(as_uuid=True)),
        sa.column("email", sa.String),
        sa.column("full_name", sa.String),
        sa.column("password_hash", sa.String),
        sa.column("is_active", sa.Boolean),
        sa.column("preferred_language", sa.String),
    )
    op.bulk_insert(
        users,
        [
            {
                "id": system_user_id,
                "email": SYSTEM_USER_EMAIL,
                "full_name": "System",
                "password_hash": pwd_context.hash(uuid.uuid4().hex),
                "is_active": False,
                "preferred_language": "en",
            }
        ],
    )


def downgrade() -> None:
    op.execute(sa.text("DELETE FROM users WHERE email = :email").bindparams(email=SYSTEM_USER_EMAIL))
    op.drop_table("channel_messages")
