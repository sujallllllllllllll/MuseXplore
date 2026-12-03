"""
MuseXplore — Hardened Backend API v2.1
SQLite persistence, staff JWT-style auth, disk-cached Neural TTS,
branded QR generation, visitor analytics, and rate-limiting middleware.
"""

from __future__ import annotations
import io
import logging
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Query, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, StreamingResponse

import auth
import database as db
from config import settings
from middleware import RateLimitMiddleware, SecurityAndTimingMiddleware
from schemas import (
    AnalyticsEventIn,
    AnalyticsSummaryOut,
    ExhibitCreate,
    ExhibitListOut,
    ExhibitOut,
    ExhibitUpdate,
    HealthResponse,
    LoginRequest,
    TokenResponse,
)
from services.qr_service import make_qr_png, validate_base_url
from services.tts_service import count_cached_files, normalize_lang, synthesize_speech

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings.TTS_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    db.init_db()
    yield


app = FastAPI(
    title=settings.APP_TITLE,
    version=settings.APP_VERSION,
    description=settings.APP_DESCRIPTION,
    lifespan=lifespan,
)

# Middleware order: Security/Timing wraps CORS & RateLimit
app.add_middleware(SecurityAndTimingMiddleware)
app.add_middleware(
    RateLimitMiddleware,
    max_requests=settings.RATE_LIMIT_REQUESTS,
    window_seconds=settings.RATE_LIMIT_WINDOW_SECONDS,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


# ──────────────────────────────────────────────────────────────────────────────
#  Health & Auth
# ──────────────────────────────────────────────────────────────────────────────
@app.get("/")
def root():
    return {"status": "ok", "message": f"{settings.APP_TITLE} v{settings.APP_VERSION}"}


@app.get("/health", response_model=HealthResponse)
def health():
    try:
        exhibits_count = db.count_exhibits()
        db_status = "ok"
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"Database unavailable: {exc}") from exc

    return HealthResponse(
        status="ok",
        version=settings.APP_VERSION,
        database=db_status,
        exhibits_count=exhibits_count,
        tts_cached_files=count_cached_files(),
    )


@app.post("/api/auth/login", response_model=TokenResponse)
def login(body: LoginRequest):
    if not auth.verify_staff_credentials(body.username, body.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )
    token = auth.create_access_token(subject=body.username)
    return TokenResponse(
        access_token=token,
        expires_in=settings.TOKEN_TTL_SECONDS,
    )


# ──────────────────────────────────────────────────────────────────────────────
#  Exhibits (Public Read + Staff-Protected CRUD)
# ──────────────────────────────────────────────────────────────────────────────
@app.get("/api/exhibits", response_model=ExhibitListOut)
def list_exhibits():
    return {"exhibits": db.list_exhibits()}


@app.get("/api/exhibits/{exhibit_id}", response_model=ExhibitOut)
def get_exhibit(exhibit_id: str):
    exhibit = db.get_exhibit(exhibit_id)
    if not exhibit:
        raise HTTPException(status_code=404, detail=f"Exhibit '{exhibit_id}' not found")
    return exhibit


@app.post("/api/exhibits", response_model=ExhibitOut, status_code=status.HTTP_201_CREATED)
def create_exhibit(body: ExhibitCreate, _staff=Depends(auth.require_staff)):
    try:
        return db.create_exhibit(body.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@app.put("/api/exhibits/{exhibit_id}", response_model=ExhibitOut)
def update_exhibit(exhibit_id: str, body: ExhibitUpdate, _staff=Depends(auth.require_staff)):
    updates = body.model_dump(exclude_unset=True)
    updated = db.update_exhibit(exhibit_id, updates)
    if not updated:
        raise HTTPException(status_code=404, detail=f"Exhibit '{exhibit_id}' not found")
    return updated


@app.delete("/api/exhibits/{exhibit_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_exhibit(exhibit_id: str, _staff=Depends(auth.require_staff)):
    if not db.delete_exhibit(exhibit_id):
        raise HTTPException(status_code=404, detail=f"Exhibit '{exhibit_id}' not found")
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ──────────────────────────────────────────────────────────────────────────────
#  QR Code Generation
# ──────────────────────────────────────────────────────────────────────────────
@app.get("/api/exhibits/{exhibit_id}/qr")
def get_exhibit_qr(
    exhibit_id: str,
    base_url: str = Query(
        default="http://localhost:5173",
        description="Frontend base URL. QR code will encode: {base_url}/exhibit/{id}",
    ),
):
    exhibit = db.get_exhibit(exhibit_id)
    if not exhibit:
        raise HTTPException(status_code=404, detail=f"Exhibit '{exhibit_id}' not found")

    try:
        clean_base = validate_base_url(base_url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    exhibit_url = f"{clean_base}/exhibit/{exhibit_id}"
    title = exhibit["content"]["en"]["title"]

    try:
        png_bytes = make_qr_png(exhibit_url, exhibit_id, title)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"QR generation failed: {exc}") from exc

    return Response(
        content=png_bytes,
        media_type="image/png",
        headers={
            "Content-Disposition": f'attachment; filename="musexplore-exhibit-{exhibit_id}-qr.png"',
            "Cache-Control": "public, max-age=86400",
        },
    )


@app.get("/api/qr-codes")
def list_all_qr_codes(
    request: Request,
    base_url: str = Query(default="http://localhost:5173"),
):
    try:
        clean_base = validate_base_url(base_url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    api_base = (settings.API_BASE_URL or str(request.base_url)).rstrip("/")
    exhibits = db.list_exhibits()
    return {
        "base_url": clean_base,
        "exhibits": [
            {
                "id": e["id"],
                "title": e["title"],
                "exhibit_url": f"{clean_base}/exhibit/{e['id']}",
                "qr_image_url": f"{api_base}/api/exhibits/{e['id']}/qr?base_url={clean_base}",
            }
            for e in exhibits
        ],
    }


# ──────────────────────────────────────────────────────────────────────────────
#  Multilingual Text-to-Speech (TTS) with Disk Cache
# ──────────────────────────────────────────────────────────────────────────────
@app.get("/api/tts")
async def generate_tts(
    text: str = Query(..., description="Text content to convert to speech"),
    lang: str = Query(default="en", description="Language code: en, hi, mr"),
):
    cleaned_text = text.strip()
    if not cleaned_text:
        raise HTTPException(status_code=400, detail="Text cannot be empty")
    if len(cleaned_text) > settings.TTS_MAX_CHARS:
        raise HTTPException(
            status_code=400,
            detail=f"Text exceeds maximum length of {settings.TTS_MAX_CHARS} characters",
        )

    target_lang = normalize_lang(lang)
    try:
        audio_bytes, engine, cache_hit = await synthesize_speech(cleaned_text, target_lang)
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    return StreamingResponse(
        io.BytesIO(audio_bytes),
        media_type="audio/mpeg",
        headers={
            "Content-Disposition": f'inline; filename="narration-{target_lang}-{engine}.mp3"',
            "Cache-Control": "public, max-age=86400",
            "X-TTS-Engine": engine,
            "X-TTS-Cache": "HIT" if cache_hit else "MISS",
        },
    )


# ──────────────────────────────────────────────────────────────────────────────
#  Visitor & AI Telemetry Analytics
# ──────────────────────────────────────────────────────────────────────────────
@app.post("/api/analytics/events", status_code=status.HTTP_202_ACCEPTED)
def track_analytics_event(body: AnalyticsEventIn):
    db.record_analytics_event(
        event_type=body.event_type,
        exhibit_id=body.exhibit_id,
        lang=body.lang,
        source=body.source,
    )
    return {"status": "recorded"}


@app.get("/api/analytics/summary", response_model=AnalyticsSummaryOut)
def analytics_summary(_staff=Depends(auth.require_staff)):
    return db.get_analytics_summary()
