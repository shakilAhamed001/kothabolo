"""Stops one account from sending a flood of requests.

The counts live in memory. With several copies of the backend, each one counts alone. The
daily limits in the database are exact and do not have this weakness.
"""

import time
from collections import defaultdict, deque

from app.core.errors import AppError


class RateLimiter:
    def __init__(self, limit: int = 120, seconds: float = 60, clock=time.monotonic):
        self._limit = limit
        self._seconds = seconds
        self._clock = clock
        self._seen: dict[str, deque[float]] = defaultdict(deque)
        self._last_cleanup = clock()

    def check(self, key: str) -> None:
        now = self._clock()
        if now - self._last_cleanup > self._seconds:
            self._last_cleanup = now
            stale = [k for k, times in self._seen.items() if now - times[-1] > self._seconds]
            for old in stale:
                del self._seen[old]
        times = self._seen[key]
        while times and now - times[0] > self._seconds:
            times.popleft()
        if len(times) >= self._limit:
            raise AppError(429, "too_many_requests", "That was very fast. Please wait a moment.")
        times.append(now)
