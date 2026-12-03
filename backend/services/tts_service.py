"""
MuseXplore TTS Service with Persistent Disk Cache
Primary: Microsoft Edge Neural TTS (edge-tts)
Fallback: Google TTS (gTTS)
Caches synthesized MP3s by SHA-256(lang + text) so repeated exhibit plays are instant.
"""

from __future__ import annotations
import hashlib
import io
import logging
from pathlib import Path
from typing import Tuple

import edge_tts
from gtts import gTTS

from config import settings

logger = logging.getLogger("musexplore.tts")

EDGE_VOICE_MAP = {
    "en": "en-IN-NeerjaNeural",
    "hi": "hi-IN-SwaraNeural",
    "mr": "mr-IN-AartiNeural",
}

SUPPORTED_LANGS = {"en", "hi", "mr"}


def normalize_lang(lang: str) -> str:
    code = lang.strip().lower()
    return code if code in SUPPORTED_LANGS else "en"


def _cache_path(text: str, lang: str, cache_dir: Path | None = None) -> Path:
    directory = cache_dir or settings.TTS_CACHE_DIR
    directory.mkdir(parents=True, exist_ok=True)
    digest = hashlib.sha256(f"{lang}:{text}".encode("utf-8")).hexdigest()
    return directory / f"{lang}-{digest}.mp3"


def count_cached_files(cache_dir: Path | None = None) -> int:
    directory = cache_dir or settings.TTS_CACHE_DIR
    if not directory.exists():
        return 0
    return sum(1 for p in directory.iterdir() if p.is_file() and p.suffix == ".mp3")


async def synthesize_speech(
    text: str, lang: str = "en", cache_dir: Path | None = None
) -> Tuple[bytes, str, bool]:
    """
    Returns (mp3_bytes, engine_used, cache_hit).
    Raises RuntimeError if all engines fail.
    """
    target_lang = normalize_lang(lang)
    path = _cache_path(text, target_lang, cache_dir)

    if path.exists() and path.stat().st_size > 0:
        return path.read_bytes(), "cache", True

    voice = EDGE_VOICE_MAP[target_lang]

    # 1. Primary: Microsoft Edge Neural TTS
    try:
        mp3_fp = io.BytesIO()
        communicate = edge_tts.Communicate(text, voice)
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                mp3_fp.write(chunk["data"])
        audio_bytes = mp3_fp.getvalue()
        if not audio_bytes:
            raise RuntimeError("Edge TTS returned empty audio stream")
        _write_cache_atomic(path, audio_bytes)
        return audio_bytes, "edge-tts", False
    except Exception as edge_err:
        logger.warning("Edge Neural TTS failed (%s); falling back to gTTS", edge_err)

        # 2. Fallback: gTTS
        try:
            tts = gTTS(text=text, lang=target_lang, slow=False)
            fallback_fp = io.BytesIO()
            tts.write_to_fp(fallback_fp)
            audio_bytes = fallback_fp.getvalue()
            if not audio_bytes:
                raise RuntimeError("gTTS returned empty audio stream")
            _write_cache_atomic(path, audio_bytes)
            return audio_bytes, "gtts", False
        except Exception as gtts_err:
            raise RuntimeError(
                f"TTS synthesis failed on all engines: Edge ({edge_err}), gTTS ({gtts_err})"
            ) from gtts_err


def _write_cache_atomic(path: Path, data: bytes) -> None:
    try:
        tmp_path = path.with_suffix(".tmp")
        tmp_path.write_bytes(data)
        tmp_path.replace(path)
    except OSError as exc:
        logger.warning("Failed to write TTS cache file %s: %s", path, exc)
