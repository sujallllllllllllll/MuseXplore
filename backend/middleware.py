"""
MuseXplore Pure-ASGI HTTP Middleware
1. Sliding-window per-IP rate limiter
2. Security headers + request latency tracking (X-Process-Time-Ms)

Implemented as pure ASGI middleware (avoiding BaseHTTPMiddleware streaming overhead).
"""

from __future__ import annotations
import json
import logging
import time
from collections import defaultdict, deque
from threading import Lock
from typing import Deque, Dict

logger = logging.getLogger("musexplore.http")


class RateLimitMiddleware:
    def __init__(self, app, max_requests: int = 120, window_seconds: int = 60):
        self.app = app
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def _client_ip(self, scope) -> str:
        for name, value in scope.get("headers", []):
            if name.lower() == b"x-forwarded-for":
                return value.decode("latin-1").split(",")[0].strip()
        client = scope.get("client")
        return client[0] if client else "unknown"

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope.get("path") in {"/", "/health"}:
            await self.app(scope, receive, send)
            return

        ip = self._client_ip(scope)
        now = time.monotonic()
        cutoff = now - self.window_seconds

        limited = False
        with self._lock:
            dq = self._hits[ip]
            while dq and dq[0] < cutoff:
                dq.popleft()
            if len(dq) >= self.max_requests:
                limited = True
            else:
                dq.append(now)

        if limited:
            body = json.dumps({"detail": "Rate limit exceeded. Please slow down."}).encode("utf-8")
            await send(
                {
                    "type": "http.response.start",
                    "status": 429,
                    "headers": [
                        (b"content-type", b"application/json"),
                        (b"content-length", str(len(body)).encode("ascii")),
                        (b"retry-after", str(self.window_seconds).encode("ascii")),
                    ],
                }
            )
            await send({"type": "http.response.body", "body": body, "more_body": False})
            return

        await self.app(scope, receive, send)


class SecurityAndTimingMiddleware:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        start = time.perf_counter()
        status_code = 500

        async def send_wrapper(message):
            nonlocal status_code
            if message["type"] == "http.response.start":
                status_code = message["status"]
                elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
                headers = list(message.get("headers", []))
                headers.extend(
                    [
                        (b"x-process-time-ms", str(elapsed_ms).encode("ascii")),
                        (b"x-content-type-options", b"nosniff"),
                        (b"x-frame-options", b"DENY"),
                        (b"referrer-policy", b"strict-origin-when-cross-origin"),
                    ]
                )
                message = {**message, "headers": headers}
            await send(message)

        await self.app(scope, receive, send_wrapper)
        elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
        logger.info("%s %s -> %s (%.2fms)", scope.get("method"), scope.get("path"), status_code, elapsed_ms)
