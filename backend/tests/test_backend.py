"""
Automated Backend Test Suite for MuseXplore API v2.1
Exercises the full FastAPI app (middleware, routing, auth, SQLite, QR, TTS cache, analytics)
in-process via ASGI without requiring network access or external ports.
"""

from __future__ import annotations
import asyncio
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

# Ensure backend/ is importable
BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

# Use isolated temp DB & TTS cache for tests
_TMP_DIR = tempfile.TemporaryDirectory()
os.environ["DATABASE_PATH"] = str(Path(_TMP_DIR.name) / "test_musexplore.db")
os.environ["TTS_CACHE_DIR"] = str(Path(_TMP_DIR.name) / "tts_cache")
os.environ["RATE_LIMIT_REQUESTS"] = "100"
os.environ["RATE_LIMIT_WINDOW_SECONDS"] = "60"

import auth  # noqa: E402
import database as db  # noqa: E402
import main  # noqa: E402
from config import settings  # noqa: E402


async def asgi_request(
    method: str,
    path: str,
    *,
    query: str = "",
    headers: dict[str, str] | None = None,
    json_body: dict | None = None,
    client_ip: str = "127.0.0.1",
) -> tuple[int, dict[str, str], bytes]:
    raw_headers: list[tuple[bytes, bytes]] = []
    body_bytes = b""
    if json_body is not None:
        body_bytes = json.dumps(json_body).encode("utf-8")
        raw_headers.append((b"content-type", b"application/json"))
        raw_headers.append((b"content-length", str(len(body_bytes)).encode("ascii")))
    if headers:
        for k, v in headers.items():
            raw_headers.append((k.lower().encode("ascii"), v.encode("ascii")))

    scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": method.upper(),
        "scheme": "http",
        "path": path,
        "raw_path": path.encode("ascii"),
        "query_string": query.encode("ascii"),
        "headers": raw_headers,
        "client": (client_ip, 12345),
        "server": ("testserver", 80),
    }

    sent_body = False
    response_done = asyncio.Event()
    status_code = 500
    resp_headers: dict[str, str] = {}
    resp_chunks: list[bytes] = []

    async def receive():
        nonlocal sent_body
        if not sent_body:
            sent_body = True
            return {"type": "http.request", "body": body_bytes, "more_body": False}
        await response_done.wait()
        return {"type": "http.disconnect"}

    async def send(message):
        nonlocal status_code
        if message["type"] == "http.response.start":
            status_code = message["status"]
            for k, v in message.get("headers", []):
                resp_headers[k.decode("latin-1").lower()] = v.decode("latin-1")
        elif message["type"] == "http.response.body":
            resp_chunks.append(message.get("body", b""))
            if not message.get("more_body", False):
                response_done.set()

    await main.app(scope, receive, send)
    return status_code, resp_headers, b"".join(resp_chunks)


def call(method: str, path: str, **kwargs):
    return asyncio.run(asgi_request(method, path, **kwargs))


class TestMuseXploreBackend(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        settings.TTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)
        db.init_db()

    def _get_staff_token(self) -> str:
        status, _, body = call(
            "POST",
            "/api/auth/login",
            json_body={
                "username": settings.ADMIN_USERNAME,
                "password": settings.ADMIN_PASSWORD,
            },
        )
        self.assertEqual(status, 200)
        return json.loads(body)["access_token"]

    def test_health_and_security_headers(self):
        status, headers, body = call("GET", "/health")
        self.assertEqual(status, 200)
        data = json.loads(body)
        self.assertEqual(data["status"], "ok")
        self.assertEqual(data["database"], "ok")
        self.assertGreaterEqual(data["exhibits_count"], 6)
        self.assertEqual(headers.get("x-content-type-options"), "nosniff")
        self.assertEqual(headers.get("x-frame-options"), "DENY")
        self.assertIn("x-process-time-ms", headers)

    def test_list_and_get_exhibits(self):
        status, _, body = call("GET", "/api/exhibits")
        self.assertEqual(status, 200)
        exhibits = json.loads(body)["exhibits"]
        self.assertGreaterEqual(len(exhibits), 6)

        status, _, body = call("GET", "/api/exhibits/1")
        self.assertEqual(status, 200)
        ex1 = json.loads(body)
        self.assertEqual(ex1["id"], "1")
        self.assertIn("en", ex1["content"])

        status, _, _ = call("GET", "/api/exhibits/nonexistent-999")
        self.assertEqual(status, 404)

    def test_staff_auth_and_exhibit_crud(self):
        status, _, _ = call(
            "POST",
            "/api/exhibits",
            json_body={
                "id": "99",
                "content": {"en": {"title": "Test", "description": "Desc"}},
            },
        )
        self.assertEqual(status, 401)

        status, _, _ = call(
            "POST",
            "/api/auth/login",
            json_body={"username": "admin", "password": "wrong"},
        )
        self.assertEqual(status, 401)

        token = self._get_staff_token()
        auth_hdr = {"Authorization": f"Bearer {token}"}

        status, _, body = call(
            "POST",
            "/api/exhibits",
            headers=auth_hdr,
            json_body={
                "id": "99",
                "image": "/images/test.png",
                "category": "Physics",
                "content": {
                    "en": {"title": "Laser Interferometer", "description": "Measures tiny displacements."}
                },
            },
        )
        self.assertEqual(status, 201)
        self.assertEqual(json.loads(body)["id"], "99")

        status, _, _ = call(
            "POST",
            "/api/exhibits",
            headers=auth_hdr,
            json_body={
                "id": "99",
                "content": {"en": {"title": "Dup", "description": "Dup"}},
            },
        )
        self.assertEqual(status, 409)

        status, _, body = call(
            "PUT",
            "/api/exhibits/99",
            headers=auth_hdr,
            json_body={"category": "Optics"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body)["category"], "Optics")

        status, _, _ = call("DELETE", "/api/exhibits/99", headers=auth_hdr)
        self.assertEqual(status, 204)

        status, _, _ = call("GET", "/api/exhibits/99")
        self.assertEqual(status, 404)

    def test_qr_generation_and_validation(self):
        status, headers, body = call(
            "GET",
            "/api/exhibits/1/qr",
            query="base_url=https://museum.example.com",
        )
        self.assertEqual(status, 200)
        self.assertEqual(headers.get("content-type"), "image/png")
        self.assertTrue(body.startswith(b"\x89PNG"))

        status, _, _ = call(
            "GET",
            "/api/exhibits/1/qr",
            query="base_url=javascript:alert(1)",
        )
        self.assertEqual(status, 400)

        status, _, body = call(
            "GET",
            "/api/qr-codes",
            query="base_url=https://museum.example.com",
        )
        self.assertEqual(status, 200)
        data = json.loads(body)
        self.assertEqual(data["base_url"], "https://museum.example.com")
        self.assertGreaterEqual(len(data["exhibits"]), 6)

    def test_tts_caching_and_validation(self):
        status, _, _ = call("GET", "/api/tts", query="text=%20%20&lang=en")
        self.assertEqual(status, 400)

        fake_mp3 = b"ID3-fake-mp3-audio-bytes"
        with patch("services.tts_service.edge_tts.Communicate") as mock_comm:
            instance = mock_comm.return_value

            async def fake_stream():
                yield {"type": "audio", "data": fake_mp3}

            instance.stream = fake_stream

            status, headers, body = call("GET", "/api/tts", query="text=Hello+Museum&lang=en")
            self.assertEqual(status, 200)
            self.assertEqual(body, fake_mp3)
            self.assertEqual(headers.get("x-tts-cache"), "MISS")
            self.assertEqual(headers.get("x-tts-engine"), "edge-tts")

        status, headers, body = call("GET", "/api/tts", query="text=Hello+Museum&lang=en")
        self.assertEqual(status, 200)
        self.assertEqual(body, fake_mp3)
        self.assertEqual(headers.get("x-tts-cache"), "HIT")
        self.assertEqual(headers.get("x-tts-engine"), "cache")

    def test_analytics_events_and_summary(self):
        status, _, _ = call(
            "POST",
            "/api/analytics/events",
            json_body={"event_type": "qr_scan", "exhibit_id": "1", "lang": "hi", "source": "camera"},
        )
        self.assertEqual(status, 202)

        status, _, _ = call("GET", "/api/analytics/summary")
        self.assertEqual(status, 401)

        token = self._get_staff_token()
        status, _, body = call(
            "GET",
            "/api/analytics/summary",
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(status, 200)
        summary = json.loads(body)
        self.assertGreaterEqual(summary["total_events"], 1)
        self.assertGreaterEqual(summary["events_by_type"].get("qr_scan", 0), 1)

    def test_expired_token_rejected(self):
        expired = auth.create_access_token("admin", ttl_seconds=-10)
        status, _, _ = call(
            "GET",
            "/api/analytics/summary",
            headers={"Authorization": f"Bearer {expired}"},
        )
        self.assertEqual(status, 401)


if __name__ == "__main__":
    unittest.main(verbosity=2)
