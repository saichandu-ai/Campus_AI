import time
from collections import defaultdict, deque
from threading import Lock
from fastapi import HTTPException, Request


class SlidingWindowRateLimiter:
    def __init__(self, max_requests: int, window_seconds: int):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check(self, key: str) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            q = self._hits[key]
            while q and q[0] < cutoff:
                q.popleft()
            if len(q) >= self.max_requests:
                raise HTTPException(
                    status_code=429,
                    detail="Too many requests. Please wait a moment and try again.",
                    headers={"Retry-After": str(self.window_seconds)},
                )
            q.append(now)


auth_limiter = SlidingWindowRateLimiter(max_requests=20, window_seconds=60)
ai_limiter = SlidingWindowRateLimiter(max_requests=30, window_seconds=60)


def rate_limit_auth(request: Request) -> None:
    ip = request.client.host if request.client else "unknown"
    auth_limiter.check(f"auth:{ip}")


def rate_limit_ai(request: Request) -> None:
    ip = request.client.host if request.client else "unknown"
    ai_limiter.check(f"ai:{ip}")
