"""
MuseXplore Pydantic Schemas
Strict request/response validation for exhibits, auth, analytics, and health checks.
"""

from __future__ import annotations
from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field, field_validator


class LocalizedContent(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: str = Field(..., min_length=1, max_length=10000)
    funFact: Optional[str] = Field(default=None, max_length=1000)


class ExhibitBase(BaseModel):
    image: Optional[str] = Field(default=None, max_length=500)
    category: Optional[str] = Field(default=None, max_length=100)
    content: Dict[str, LocalizedContent]

    @field_validator("content")
    @classmethod
    def must_have_english(cls, v: Dict[str, LocalizedContent]) -> Dict[str, LocalizedContent]:
        if "en" not in v:
            raise ValueError("Exhibit content must include an 'en' localization")
        return v


class ExhibitCreate(ExhibitBase):
    id: str = Field(..., min_length=1, max_length=64, pattern=r"^[a-zA-Z0-9_-]+$")


class ExhibitUpdate(BaseModel):
    image: Optional[str] = Field(default=None, max_length=500)
    category: Optional[str] = Field(default=None, max_length=100)
    content: Optional[Dict[str, LocalizedContent]] = None


class ExhibitOut(ExhibitBase):
    id: str


class ExhibitSummary(BaseModel):
    id: str
    title: str
    image: Optional[str] = None
    category: Optional[str] = None


class ExhibitListOut(BaseModel):
    exhibits: List[ExhibitSummary]


class LoginRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=100)
    password: str = Field(..., min_length=1, max_length=200)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int


class AnalyticsEventIn(BaseModel):
    event_type: Literal["exhibit_view", "qr_scan", "tts_play", "ai_command"]
    exhibit_id: Optional[str] = Field(default=None, max_length=64)
    lang: Optional[Literal["en", "hi", "mr"]] = None
    source: Optional[str] = Field(default=None, max_length=64)


class ExhibitMetric(BaseModel):
    exhibit_id: str
    count: int


class AnalyticsSummaryOut(BaseModel):
    total_events: int
    events_by_type: Dict[str, int]
    events_by_language: Dict[str, int]
    top_exhibits: List[ExhibitMetric]


class HealthResponse(BaseModel):
    status: str
    version: str
    database: str
    exhibits_count: int
    tts_cached_files: int
