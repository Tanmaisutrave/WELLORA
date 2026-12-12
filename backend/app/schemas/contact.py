"""
Pydantic schemas for public contact submission and admin enquiry management.
"""
from __future__ import annotations

import re
from typing import Optional
from pydantic import BaseModel, EmailStr, field_validator


_CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_HTML_TAG_RE = re.compile(r"<[^>]+>")


def _sanitize_text(value: str) -> str:
    cleaned = _CONTROL_CHARS_RE.sub("", value)
    cleaned = _HTML_TAG_RE.sub("", cleaned)
    return cleaned.strip()


class ContactSubmitRequest(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    subject: str
    message: str

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        cleaned = _sanitize_text(v)
        if len(cleaned) < 2:
            raise ValueError("Please enter your full name (at least 2 characters).")
        if len(cleaned) > 150:
            raise ValueError("Name must not exceed 150 characters.")
        return cleaned

    @field_validator("email")
    @classmethod
    def validate_email_len(cls, v: EmailStr) -> str:
        email_str = str(v).strip().lower()
        if len(email_str) > 255:
            raise ValueError("Email address is too long.")
        return email_str

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = _sanitize_text(v)
        if not cleaned:
            return None
        if len(cleaned) > 40:
            raise ValueError("Phone number must not exceed 40 characters.")
        if not re.match(r"^[0-9+\-()\s.]{5,40}$", cleaned):
            raise ValueError("Please enter a valid phone number.")
        return cleaned

    @field_validator("subject")
    @classmethod
    def validate_subject(cls, v: str) -> str:
        cleaned = _sanitize_text(v)
        if len(cleaned) < 2:
            raise ValueError("Please select or enter a subject.")
        if len(cleaned) > 100:
            raise ValueError("Subject must not exceed 100 characters.")
        return cleaned

    @field_validator("message")
    @classmethod
    def validate_message(cls, v: str) -> str:
        cleaned = _sanitize_text(v)
        if len(cleaned) < 20:
            raise ValueError("Message must be at least 20 characters.")
        if len(cleaned) > 2000:
            raise ValueError("Message must not exceed 2000 characters.")
        return cleaned


class UpdateContactEnquiryRequest(BaseModel):
    status: Optional[str] = None
    admin_response: Optional[str] = None

    @field_validator("admin_response")
    @classmethod
    def validate_response(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = _sanitize_text(v)
        if len(cleaned) > 2000:
            raise ValueError("Response must not exceed 2000 characters.")
        return cleaned or None
