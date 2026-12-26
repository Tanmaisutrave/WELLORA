"""
SQLAlchemy 2.x database engine, session factory, and dependency injection helper.
"""
from __future__ import annotations

from typing import Generator
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker, DeclarativeBase, Session

from app.core.config import settings


# ---------------------------------------------------------------------------
# Engine
# ---------------------------------------------------------------------------
_is_sqlite = settings.DATABASE_URL.startswith("sqlite")
_engine_kwargs: dict = {
    "pool_pre_ping": True,
    "echo": settings.is_development,
}
if _is_sqlite:
    _engine_kwargs["connect_args"] = {"check_same_thread": False}
else:
    _engine_kwargs.update({"pool_recycle": 3600, "pool_size": 10, "max_overflow": 20})

engine = create_engine(settings.DATABASE_URL, **_engine_kwargs)


def _build_strict_mysql_sql_mode(current_mode: str | None) -> str | None:
    """
    Append STRICT_TRANS_TABLES when no strict mode is active, preserving
    existing server modes such as ANSI_QUOTES and ONLY_FULL_GROUP_BY.
    Returns None when strict mode is already enabled.
    """
    modes = [m.strip() for m in (current_mode or "").split(",") if m.strip()]
    if "STRICT_TRANS_TABLES" in modes or "STRICT_ALL_TABLES" in modes:
        return None
    modes.append("STRICT_TRANS_TABLES")
    return ",".join(modes)


def configure_dbapi_connection(
    dbapi_connection,
    *,
    is_mysql: bool,
    is_sqlite: bool,
) -> None:
    """Configure per-connection integrity and strict mode without clobbering server sql_mode."""
    cursor = dbapi_connection.cursor()
    try:
        if is_mysql:
            cursor.execute("SET FOREIGN_KEY_CHECKS=1")
            cursor.execute("SELECT @@SESSION.sql_mode")
            row = cursor.fetchone()
            current_mode = row[0] if row else ""
            updated_mode = _build_strict_mysql_sql_mode(current_mode)
            if updated_mode is not None:
                cursor.execute("SET SESSION sql_mode = %s", (updated_mode,))
        elif is_sqlite:
            cursor.execute("PRAGMA foreign_keys=ON")
    finally:
        cursor.close()


# Enforce strict FK constraints on connection while preserving server sql_mode
@event.listens_for(engine, "connect")
def set_db_strict_mode(dbapi_connection, connection_record):
    configure_dbapi_connection(
        dbapi_connection,
        is_mysql=settings.DATABASE_URL.startswith("mysql"),
        is_sqlite=_is_sqlite,
    )


# ---------------------------------------------------------------------------
# Session factory
# ---------------------------------------------------------------------------
SessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
)


# ---------------------------------------------------------------------------
# Base model class
# ---------------------------------------------------------------------------
class Base(DeclarativeBase):
    pass


# ---------------------------------------------------------------------------
# FastAPI dependency
# ---------------------------------------------------------------------------
def get_db() -> Generator[Session, None, None]:
    """Yield a database session and ensure it is closed after the request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
