import time
import uuid

from fastapi import HTTPException, status

from src.config import settings

WINDOW_SECONDS = 60

# In-process fixed-window counter per API key (research.md — POC scale, single backend
# process; no Redis/external dependency). Not distributed, does not survive a process
# restart — acceptable per research.md's rate-limiting decision.
_counters: dict[uuid.UUID, tuple[int, float]] = {}  # api_key_id -> (count, window_start_epoch)


def check_and_increment(api_key_id: uuid.UUID) -> None:
    """Raises HTTPException(429) if `api_key_id` has exceeded
    settings.api_key_rate_limit_per_minute requests within the current fixed 60s window."""
    now = time.monotonic()
    count, window_start = _counters.get(api_key_id, (0, now))

    if now - window_start >= WINDOW_SECONDS:
        count, window_start = 0, now

    count += 1
    _counters[api_key_id] = (count, window_start)

    if count > settings.api_key_rate_limit_per_minute:
        retry_after = max(1, int(WINDOW_SECONDS - (now - window_start)))
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded.",
            headers={"Retry-After": str(retry_after)},
        )


def _reset() -> None:
    """Test helper — clears all counters."""
    _counters.clear()
