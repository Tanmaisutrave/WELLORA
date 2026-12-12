"""
Shared timestamp mixin used by all models.
Stored as VARCHAR(30) ISO-8601 strings for maximum database portability
(works with both MySQL and SQLite test database without datetime coercion issues).
"""
from __future__ import annotations

from typing import Optional
from sqlalchemy import String
from sqlalchemy.orm import mapped_column, MappedColumn


class TimestampMixin:
    """Adds created_at / updated_at columns to any model that inherits it."""

    created_at: MappedColumn[Optional[str]] = mapped_column(
        String(30),
        nullable=True,
    )
    updated_at: MappedColumn[Optional[str]] = mapped_column(
        String(30),
        nullable=True,
    )
