"""
Tests for Settings database URL assembly with special password characters,
DATABASE_URL override, Alembic interpolation safety, and SQLite compatibility.
"""
from __future__ import annotations

import pytest
from alembic.config import Config
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url

from app.core.config import Settings


class TestDatabaseUrlConfig:
    @pytest.mark.parametrize(
        "raw_password",
        [
            "pass@123",
            "pass:123",
            "pass/123",
            "pass#123",
            "pass%123",
            "p@ss:w/ord#100%!",
        ],
    )
    def test_special_characters_in_password_escaped_safely(self, raw_password: str):
        s = Settings(
            _env_file=None,
            DB_HOST="localhost",
            DB_PORT=3306,
            DB_USER="wellora_user",
            DB_PASSWORD=raw_password,
            DB_NAME="wellora_db",
            DATABASE_URL="",
        )
        parsed = make_url(s.DATABASE_URL)
        assert parsed.drivername == "mysql+pymysql"
        assert parsed.username == "wellora_user"
        assert parsed.password == raw_password
        assert parsed.host == "localhost"
        assert parsed.port == 3306
        assert parsed.database == "wellora_db"

        # Verify SQLAlchemy engine constructs cleanly without host mangling (e.g. '123@localhost')
        eng = create_engine(s.DATABASE_URL)
        try:
            assert eng.url.host == "localhost"
            assert eng.url.password == raw_password
        finally:
            eng.dispose()

    def test_empty_password_builds_valid_mysql_url(self):
        s = Settings(
            _env_file=None,
            DB_HOST="localhost",
            DB_PORT=3306,
            DB_USER="root",
            DB_PASSWORD="",
            DB_NAME="wellora_db",
            DATABASE_URL="",
        )
        parsed = make_url(s.DATABASE_URL)
        assert parsed.host == "localhost"
        assert parsed.username == "root"
        assert parsed.password is None

    def test_database_url_override_preserved_for_mysql_and_sqlite(self):
        sqlite_s = Settings(_env_file=None, DATABASE_URL="sqlite:///./test_wellora.db")
        assert sqlite_s.DATABASE_URL == "sqlite:///./test_wellora.db"
        assert make_url(sqlite_s.DATABASE_URL).drivername == "sqlite"

        custom_mysql = "mysql+pymysql://custom:p%40ss@db.internal:3307/custom_db"
        mysql_s = Settings(_env_file=None, DATABASE_URL=custom_mysql)
        assert mysql_s.DATABASE_URL == custom_mysql
        parsed = make_url(mysql_s.DATABASE_URL)
        assert parsed.host == "db.internal"
        assert parsed.port == 3307
        assert parsed.password == "p@ss"

    def test_alembic_config_handles_percent_encoded_password(self):
        s = Settings(
            _env_file=None,
            DB_HOST="localhost",
            DB_PORT=3306,
            DB_USER="wellora_user",
            DB_PASSWORD="p@ss:w/ord#100%",
            DB_NAME="wellora_db",
            DATABASE_URL="",
        )
        cfg = Config("alembic.ini")
        cfg.set_main_option("sqlalchemy.url", s.DATABASE_URL.replace("%", "%%"))
        parsed = make_url(cfg.get_main_option("sqlalchemy.url"))
        assert parsed.password == "p@ss:w/ord#100%"
        assert parsed.host == "localhost"
