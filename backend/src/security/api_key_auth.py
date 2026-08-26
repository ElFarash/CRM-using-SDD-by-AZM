from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.api_key import ApiKey
from src.services import api_key_service, rate_limit_service


def _extract_bearer_token(request: Request) -> str:
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing or invalid API key."
        )
    token = auth_header[len("Bearer "):].strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing or invalid API key."
        )
    return token


async def require_api_key(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> ApiKey:
    """FastAPI dependency — resolves an active ApiKey from the `Authorization: Bearer <token>`
    header, distinct from and independent of JWT/RBAC (`get_current_user`/`require_permission`)
    per research.md. Fail-closed: any missing/invalid/revoked key raises 401 (FR-004). Applies
    the per-key rate limit (FR-006) and updates `last_used_at` on every successful auth
    (FR-007)."""
    token = _extract_bearer_token(request)

    key = await api_key_service.verify(db, token)
    if key is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing or invalid API key."
        )

    rate_limit_service.check_and_increment(key.id)

    await api_key_service.touch_last_used(db, key)

    return key
