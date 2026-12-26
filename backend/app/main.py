"""
WELLORA FastAPI application entry point.
"""
from __future__ import annotations

from contextlib import asynccontextmanager
import logging
import os
from pathlib import Path
import sys

from fastapi import FastAPI, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from sqlalchemy import inspect, text

from app.core.config import settings
from app.core.database import SessionLocal, engine
from app.core.rate_limit import limiter
from app.api.v1.router import api_router

logger = logging.getLogger("wellora")


def verify_database_startup(db_engine=engine) -> bool:
    """
    Run startup database connectivity and schema readiness check.
    Returns True if the database is reachable and core tables exist, False otherwise.
    """
    try:
        with db_engine.connect() as conn:
            conn.execute(text("SELECT 1"))
            has_users_table = inspect(conn).has_table("users")
        if not has_users_table:
            logger.warning(
                "WELLORA database is reachable, but tables are missing. "
                "Run 'alembic upgrade head' from backend/."
            )
            return False
        return True
    except Exception as exc:
        logger.error(
            "WELLORA could not connect to the configured database (%s). "
            "Verify MySQL is running and backend/.env credentials match.",
            exc,
        )
        return False


@asynccontextmanager
async def lifespan(app_instance: FastAPI):
    # Skip external DB bootstrap during unit tests (tests override get_db with SQLite)
    if not os.environ.get("PYTEST_CURRENT_TEST") and not app_instance.dependency_overrides:
        has_users_table = verify_database_startup(engine)
        if has_users_table and settings.is_development and settings.SEED_ENABLED:
            backend_root = str(Path(__file__).resolve().parent.parent)
            if backend_root not in sys.path:
                sys.path.insert(0, backend_root)
            from scripts.seed import seed_database

            db = SessionLocal()
            try:
                seed_database(db)
            except Exception as exc:
                db.rollback()
                logger.warning("Development auto-seed skipped due to error: %s", exc)
            finally:
                db.close()
    yield


# ---------------------------------------------------------------------------
# App instance
# ---------------------------------------------------------------------------
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "WELLORA – University Mental Health and Wellbeing Platform API. "
        "Supports Student, Counsellor, and Administrator portals."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# Middleware
# ---------------------------------------------------------------------------
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(api_router)


# ---------------------------------------------------------------------------
# Root & Health check
# ---------------------------------------------------------------------------
@app.get("/", tags=["Health"], include_in_schema=False)
def root():
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "ok",
        "health": "/health",
        "docs": "/docs",
        "api_prefix": "/api/v1",
    }


@app.get("/favicon.ico", include_in_schema=False)
def favicon():
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok", "version": settings.APP_VERSION, "environment": settings.ENVIRONMENT}


# ---------------------------------------------------------------------------
# Global error handler (safe messages – no internal details leaked)
# ---------------------------------------------------------------------------
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    # Log internally and return a JSONResponse so CORSMiddleware headers are preserved
    logger.exception("Unhandled error on %s %s", request.method, request.url.path, exc_info=exc)
    detail = (
        f"Server error ({type(exc).__name__}). Check backend logs and database connection."
        if settings.is_development
        else "An unexpected error occurred. Please try again later."
    )
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": detail},
    )
