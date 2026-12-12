"""
Shared utility helpers.
"""
from __future__ import annotations

import math
from typing import Any, List, Optional
from datetime import datetime, timezone


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def today_str() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def paginate(query, page: int, page_size: int):
    """Apply offset/limit pagination and return (items, total, pages)."""
    total = query.count()
    pages = max(1, math.ceil(total / page_size))
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    return items, total, pages


def csv_to_list(value: Optional[str]) -> List[str]:
    """Convert comma-separated DB string to list."""
    if not value:
        return []
    return [v.strip() for v in value.split(",") if v.strip()]


def list_to_csv(items: Optional[List[str]]) -> Optional[str]:
    """Convert list to comma-separated string for DB storage."""
    if not items:
        return None
    return ",".join(items)


def build_paginated_response(items: List[Any], total: int, page: int, page_size: int) -> dict:
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": max(1, math.ceil(total / page_size)),
    }
