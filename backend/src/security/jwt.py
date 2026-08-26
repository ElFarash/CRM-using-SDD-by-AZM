from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt

from src.config import settings

ALGORITHM = "HS256"


def create_access_token(subject: str, extra_claims: dict | None = None) -> tuple[str, int]:
    expires_delta = timedelta(minutes=settings.jwt_expire_minutes)
    expire = datetime.now(timezone.utc) + expires_delta
    payload = {"sub": subject, "exp": expire, **(extra_claims or {})}
    token = jwt.encode(payload, settings.jwt_secret, algorithm=ALGORITHM)
    return token, int(expires_delta.total_seconds())


def decode_access_token(token: str) -> str | None:
    claims = decode_access_token_claims(token)
    return claims.get("sub") if claims else None


def decode_access_token_claims(token: str) -> dict | None:
    try:
        return jwt.decode(token, settings.jwt_secret, algorithms=[ALGORITHM])
    except JWTError:
        return None
