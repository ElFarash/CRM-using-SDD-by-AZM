import secrets
import uuid
from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.api_key import ApiKey
from src.models.user import User
from src.security.hashing import hash_api_key, verify_api_key
from src.services import audit_service

TOKEN_PREFIX_LENGTH = 8


async def issue(session: AsyncSession, name: str, actor: User | None) -> tuple[ApiKey, str]:
    """Generates a new random token, persists only its hash + display prefix, and returns
    the ApiKey row alongside the raw token — the only time the raw token is ever available
    (FR-001)."""
    token = secrets.token_urlsafe(32)
    key = ApiKey(
        name=name.strip(),
        key_hash=hash_api_key(token),
        key_prefix=token[:TOKEN_PREFIX_LENGTH],
        is_active=True,
        created_by_user_id=actor.id if actor is not None else None,
    )
    session.add(key)
    await session.flush()
    await audit_service.log(session, actor, "api_key", key.id, "create", None)
    await session.commit()
    await session.refresh(key)
    return key, token


async def list_keys(session: AsyncSession) -> list[ApiKey]:
    result = await session.execute(select(ApiKey).order_by(ApiKey.created_at.desc()))
    return list(result.scalars().all())


async def get_key_by_id(session: AsyncSession, key_id: uuid.UUID) -> ApiKey:
    result = await session.execute(select(ApiKey).where(ApiKey.id == key_id))
    key = result.scalar_one_or_none()
    if key is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="API key not found.")
    return key


async def revoke(session: AsyncSession, key_id: uuid.UUID, actor: User | None) -> ApiKey:
    """One-way state transition (active -> revoked); there is no re-activate path
    (data-model.md)."""
    key = await get_key_by_id(session, key_id)
    if key.is_active:
        key.is_active = False
        await audit_service.log(session, actor, "api_key", key.id, "update", {"is_active": {"before": True, "after": False}})
        await session.commit()
        await session.refresh(key)
    return key


async def verify(session: AsyncSession, token: str) -> ApiKey | None:
    """Resolves an active ApiKey matching the presented raw token, or None. Looked up by hash
    (not a linear scan) — the hash is unique, so an equality match against key_hash is
    sufficient; verify_api_key double-checks with a constant-time comparison."""
    candidate_hash = hash_api_key(token)
    result = await session.execute(select(ApiKey).where(ApiKey.key_hash == candidate_hash))
    key = result.scalar_one_or_none()
    if key is None or not key.is_active:
        return None
    if not verify_api_key(token, key.key_hash):
        return None
    return key


async def touch_last_used(session: AsyncSession, key: ApiKey) -> None:
    key.last_used_at = datetime.now(timezone.utc)
    await session.commit()
