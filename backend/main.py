"""
MuseXplore — Backend API v2.0
Serves exhibit data with multilingual support and server-side QR code generation.
"""

from __future__ import annotations
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, StreamingResponse
import json, os, io
import qrcode
from PIL import Image, ImageDraw, ImageFont
from gtts import gTTS
import edge_tts

# Voice mappings for Microsoft Edge Neural TTS (Ultra-realistic Indian voices)
EDGE_VOICE_MAP = {
    "en": "en-IN-NeerjaNeural",
    "hi": "hi-IN-SwaraNeural",
    "mr": "mr-IN-AartiNeural",
}


# ──────────────────────────────────────────────────────────────────────────────
#  App setup
# ──────────────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="MuseXplore API",
    version="2.0.0",
    description="Backend for Nehru Science Centre interactive exhibit guide.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_PATH = os.path.join(os.path.dirname(__file__), "data", "exhibits.json")


# ──────────────────────────────────────────────────────────────────────────────
#  Data helpers  (reload on every request → edits take effect without restart)
# ──────────────────────────────────────────────────────────────────────────────
def load_exhibits() -> dict:
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


# ──────────────────────────────────────────────────────────────────────────────
#  Font helper  (tries common Windows / Linux paths, falls back to default)
# ──────────────────────────────────────────────────────────────────────────────
FONT_CANDIDATES = [
    "C:/Windows/Fonts/arial.ttf",
    "C:/Windows/Fonts/Arial.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
]

def load_font(size: int):
    for path in FONT_CANDIDATES:
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return ImageFont.load_default()


# ──────────────────────────────────────────────────────────────────────────────
#  QR code generation
# ──────────────────────────────────────────────────────────────────────────────
def make_qr_png(url: str, exhibit_id: str, exhibit_title: str) -> bytes:
    """
    Generate a branded QR code card as PNG bytes.

    Uses the plain PIL image factory (no StyledPilImage) for maximum compatibility.
    The QR code encodes `url` so any phone camera can open the exhibit page directly.
    """
    # ── 1. Generate QR ───────────────────────────────────────────────────────
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=4,
    )
    qr.add_data(url)
    qr.make(fit=True)

    # Use plain make_image — guaranteed to work with any Pillow version
    qr_img = qr.make_image(fill_color="#0d0d1a", back_color="white").convert("RGB")
    qr_w, qr_h = qr_img.size   # always square

    # ── 2. Build branded card ────────────────────────────────────────────────
    PAD      = 32
    HEADER_H = 64
    FOOTER_H = 88
    card_w   = qr_w + PAD * 2
    card_h   = qr_h + PAD * 2 + HEADER_H + FOOTER_H

    card = Image.new("RGB", (card_w, card_h), "#ffffff")
    draw = ImageDraw.Draw(card)

    # Fonts
    font_lg  = load_font(20)
    font_md  = load_font(14)
    font_sm  = load_font(12)

    # Header background
    draw.rectangle([0, 0, card_w, HEADER_H], fill="#0d0d1a")

    # Header text
    draw.text((PAD, 14), "MuseXplore",            fill="#6366f1", font=font_lg)
    draw.text((PAD, 40), "Nehru Science Centre",  fill="#94a3b8", font=font_sm)

    # Paste QR on card
    card.paste(qr_img, (PAD, HEADER_H + PAD))

    # Footer
    footer_y = HEADER_H + PAD + qr_h + PAD // 2
    draw.rectangle([0, footer_y, card_w, card_h], fill="#f1f5f9")

    # Accent line at top of footer
    draw.rectangle([0, footer_y, card_w, footer_y + 4], fill="#6366f1")

    title_label = exhibit_title[:38] + ("…" if len(exhibit_title) > 38 else "")
    draw.text((PAD, footer_y + 10), f"EXHIBIT #{exhibit_id}", fill="#6366f1", font=font_md)
    draw.text((PAD, footer_y + 34), title_label,              fill="#0d0d1a", font=font_lg)
    draw.text((PAD, footer_y + 62), "Scan to explore",        fill="#64748b", font=font_sm)

    # ── 3. Serialise to PNG bytes ────────────────────────────────────────────
    buf = io.BytesIO()
    card.save(buf, format="PNG")
    return buf.getvalue()


# ──────────────────────────────────────────────────────────────────────────────
#  Routes
# ──────────────────────────────────────────────────────────────────────────────
@app.get("/")
def root():
    return {"status": "ok", "message": "MuseXplore API v2.0"}


@app.get("/api/exhibits")
def list_exhibits():
    data = load_exhibits()
    return {
        "exhibits": [
            {"id": e["id"], "title": e["content"]["en"]["title"], "image": e.get("image")}
            for e in data["exhibits"]
        ]
    }


@app.get("/api/exhibits/{exhibit_id}")
def get_exhibit(exhibit_id: str):
    data = load_exhibits()
    for e in data["exhibits"]:
        if e["id"] == exhibit_id:
            return e
    raise HTTPException(status_code=404, detail=f"Exhibit '{exhibit_id}' not found")


@app.get("/api/exhibits/{exhibit_id}/qr")
def get_exhibit_qr(
    exhibit_id: str,
    base_url: str = Query(
        default="http://localhost:5173",
        description="Frontend base URL. QR code will encode: {base_url}/exhibit/{id}",
    ),
):
    """
    Returns a branded PNG QR code for the given exhibit.
    The QR code encodes the exhibit page URL so any phone camera opens it directly.
    """
    data = load_exhibits()
    exhibit = next((e for e in data["exhibits"] if e["id"] == exhibit_id), None)
    if not exhibit:
        raise HTTPException(status_code=404, detail=f"Exhibit '{exhibit_id}' not found")

    exhibit_url = f"{base_url.rstrip('/')}/exhibit/{exhibit_id}"
    title       = exhibit["content"]["en"]["title"]

    try:
        png_bytes = make_qr_png(exhibit_url, exhibit_id, title)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"QR generation failed: {exc}")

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
    base_url: str = Query(default="http://localhost:5173"),
):
    """Lists all exhibits with their QR code image URLs and exhibit page URLs."""
    data     = load_exhibits()
    api_base = "http://localhost:8000"
    return {
        "base_url": base_url,
        "exhibits": [
            {
                "id":           e["id"],
                "title":        e["content"]["en"]["title"],
                "exhibit_url":  f"{base_url.rstrip('/')}/exhibit/{e['id']}",
                "qr_image_url": f"{api_base}/api/exhibits/{e['id']}/qr?base_url={base_url}",
            }
            for e in data["exhibits"]
        ],
    }


# ──────────────────────────────────────────────────────────────────────────────
#  Multilingual Text-to-Speech (TTS) Endpoint
# ──────────────────────────────────────────────────────────────────────────────
@app.get("/api/tts")
async def generate_tts(
    text: str = Query(..., description="Text content to convert to speech"),
    lang: str = Query(default="en", description="Language code: en, hi, mr"),
):
    """
    Generates high-quality, ultra-realistic Neural MP3 audio for exhibit text.
    Primary Engine: Microsoft Edge Neural AI Voices (en-IN-NeerjaNeural, hi-IN-SwaraNeural, mr-IN-AartiNeural).
    Fallback Engine: Google TTS (gTTS).
    """
    if not text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty")

    target_lang = lang.lower()
    voice = EDGE_VOICE_MAP.get(target_lang, "en-IN-NeerjaNeural")

    # 1. Primary: Try Microsoft Edge Neural TTS (Ultra-realistic human AI voices)
    try:
        mp3_fp = io.BytesIO()
        communicate = edge_tts.Communicate(text, voice)
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                mp3_fp.write(chunk["data"])
        
        mp3_fp.seek(0)
        return StreamingResponse(
            mp3_fp,
            media_type="audio/mpeg",
            headers={
                "Content-Disposition": f'inline; filename="narration-{target_lang}-neural.mp3"',
                "Cache-Control": "public, max-age=86400",
            },
        )
    except Exception as edge_err:
        print(f"⚠️ Edge Neural TTS failed: {edge_err}. Falling back to gTTS...")
        
        # 2. Fallback: gTTS (Google Translate voice)
        try:
            tts_lang = "mr" if target_lang == "mr" else ("hi" if target_lang == "hi" else "en")
            tts = gTTS(text=text, lang=tts_lang, slow=False)
            fallback_fp = io.BytesIO()
            tts.write_to_fp(fallback_fp)
            fallback_fp.seek(0)

            return StreamingResponse(
                fallback_fp,
                media_type="audio/mpeg",
                headers={
                    "Content-Disposition": f'inline; filename="narration-{target_lang}-gtts.mp3"',
                    "Cache-Control": "public, max-age=3600",
                },
            )
        except Exception as gtts_err:
            raise HTTPException(
                status_code=500,
                detail=f"TTS synthesis failed on all engines: Edge ({edge_err}), gTTS ({gtts_err})",
            )

