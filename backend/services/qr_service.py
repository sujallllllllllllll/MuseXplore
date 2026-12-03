"""
MuseXplore Branded QR Code Card Generator
Generates high-contrast printable PNG QR cards with museum branding.
"""

from __future__ import annotations
import io
from functools import lru_cache
from urllib.parse import urlparse

import qrcode
from PIL import Image, ImageDraw, ImageFont

FONT_CANDIDATES = [
    "C:/Windows/Fonts/arial.ttf",
    "C:/Windows/Fonts/Arial.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/System/Library/Fonts/Helvetica.ttc",
]


@lru_cache(maxsize=8)
def load_font(size: int):
    for path in FONT_CANDIDATES:
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return ImageFont.load_default()


def validate_base_url(base_url: str) -> str:
    cleaned = base_url.strip().rstrip("/")
    parsed = urlparse(cleaned)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise ValueError("base_url must be a valid http(s) URL")
    return cleaned


@lru_cache(maxsize=64)
def make_qr_png(url: str, exhibit_id: str, exhibit_title: str) -> bytes:
    """
    Generate a branded QR code card as PNG bytes (cached in-memory via LRU).
    """
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=4,
    )
    qr.add_data(url)
    qr.make(fit=True)

    qr_img = qr.make_image(fill_color="#0d0d1a", back_color="white").convert("RGB")
    qr_w, qr_h = qr_img.size

    pad = 32
    header_h = 64
    footer_h = 88
    card_w = qr_w + pad * 2
    card_h = qr_h + pad * 2 + header_h + footer_h

    card = Image.new("RGB", (card_w, card_h), "#ffffff")
    draw = ImageDraw.Draw(card)

    font_lg = load_font(20)
    font_md = load_font(14)
    font_sm = load_font(12)

    draw.rectangle([0, 0, card_w, header_h], fill="#0d0d1a")
    draw.text((pad, 14), "MuseXplore", fill="#6366f1", font=font_lg)
    draw.text((pad, 40), "Nehru Science Centre", fill="#94a3b8", font=font_sm)

    card.paste(qr_img, (pad, header_h + pad))

    footer_y = header_h + pad + qr_h + pad // 2
    draw.rectangle([0, footer_y, card_w, card_h], fill="#f1f5f9")
    draw.rectangle([0, footer_y, card_w, footer_y + 4], fill="#6366f1")

    title_label = exhibit_title[:38] + ("…" if len(exhibit_title) > 38 else "")
    draw.text((pad, footer_y + 10), f"EXHIBIT #{exhibit_id}", fill="#6366f1", font=font_md)
    draw.text((pad, footer_y + 34), title_label, fill="#0d0d1a", font=font_lg)
    draw.text((pad, footer_y + 62), "Scan to explore", fill="#64748b", font=font_sm)

    buf = io.BytesIO()
    card.save(buf, format="PNG")
    return buf.getvalue()
