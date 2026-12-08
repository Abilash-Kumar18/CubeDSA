import time
from collections import defaultdict, deque

from app.common.errors import ApiException


class SlidingWindowRateLimiter:
    """In-memory sliding-window rate limiter (drop-in interface for Redis)."""

    def __init__(self) -> None:
        self._buckets: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str, limit: int, window_seconds: int) -> None:
        now = time.monotonic()
        cutoff = now - window_seconds
        bucket = self._buckets[key]
        while bucket and bucket[0] <= cutoff:
            bucket.popleft()

        if len(bucket) >= limit:
            retry_after = max(1, int(window_seconds - (now - bucket[0])))
            raise ApiException(
                429,
                "RATE_LIMIT_EXCEEDED",
                "Too many requests. Please slow down and try again later.",
                details={"retryAfterSeconds": retry_after},
            )
        bucket.append(now)

    def reset(self) -> None:
        self._buckets.clear()


auth_rate_limiter = SlidingWindowRateLimiter()
