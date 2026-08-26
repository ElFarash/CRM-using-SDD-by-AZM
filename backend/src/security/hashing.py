import hashlib
import hmac

from passlib.context import CryptContext

_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(plain_password: str) -> str:
    return _pwd_context.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    return _pwd_context.verify(plain_password, password_hash)


# API keys are long, high-entropy, randomly generated tokens (not user-chosen), so bcrypt's
# ~72-byte truncation risk applies. A plain SHA-256 digest is standard practice for verifying
# high-entropy tokens (research.md) and doesn't need salting-per-attempt slowdown since the
# token isn't guessable via dictionary attack.
def hash_api_key(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def verify_api_key(token: str, key_hash: str) -> bool:
    return hmac.compare_digest(hash_api_key(token), key_hash)
