"""
Tests for Settings database URL assembly with special password characters,
DATABASE_URL override, Alembic interpolation safety, and SQLite compatibility.
"""
from __future__ import annotations

import pytest
from alembic.config import Config
from sqlalchemy import Column, Integer, MetaData, Table, create_engine
from sqlalchemy.engine import make_url

from app.core.config import Settings
from app.core.database import _build_strict_mysql_sql_mode, configure_dbapi_connection
from app.main import verify_database_startup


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

    def test_database_url_override_preserves_aiven_ssl_query_params(self):
        aiven_url = (
            "mysql+pymysql://avnadmin:secret@mysql-host.aivencloud.com:25060/wellora_db"
            "?ssl_ca=%2Fetc%2Fssl%2Fca.pem&ssl_verify_cert=true"
        )
        s = Settings(_env_file=None, DATABASE_URL=aiven_url)
        assert s.DATABASE_URL == aiven_url
        eng = create_engine(s.DATABASE_URL)
        try:
            assert eng.url.host == "mysql-host.aivencloud.com"
            assert eng.url.port == 25060
            assert eng.url.database == "wellora_db"
            assert eng.url.query.get("ssl_ca") == "/etc/ssl/ca.pem"
            assert eng.url.query.get("ssl_verify_cert") == "true"
        finally:
            eng.dispose()


class TestMySqlSqlModeAndStartupHealthCheck:
    def test_build_strict_mysql_sql_mode_preserves_ansi_quotes(self):
        aiven_strict = (
            "REAL_AS_FLOAT,PIPES_AS_CONCAT,ANSI_QUOTES,IGNORE_SPACE,"
            "ONLY_FULL_GROUP_BY,STRICT_ALL_TABLES"
        )
        assert _build_strict_mysql_sql_mode(aiven_strict) is None

        local_strict = "ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE"
        assert _build_strict_mysql_sql_mode(local_strict) is None

        ansi_non_strict = "REAL_AS_FLOAT,PIPES_AS_CONCAT,ANSI_QUOTES,IGNORE_SPACE"
        updated = _build_strict_mysql_sql_mode(ansi_non_strict)
        assert updated is not None
        assert "ANSI_QUOTES" in updated.split(",")
        assert "STRICT_TRANS_TABLES" in updated.split(",")

        assert _build_strict_mysql_sql_mode("") == "STRICT_TRANS_TABLES"
        assert _build_strict_mysql_sql_mode(None) == "STRICT_TRANS_TABLES"

    def test_configure_dbapi_connection_preserves_aiven_sql_mode(self):
        class FakeCursor:
            def __init__(self, current_mode: str):
                self.current_mode = current_mode
                self.executed: list[tuple[str, object]] = []
                self.closed = False

            def execute(self, sql: str, params=None):
                self.executed.append((sql, params))

            def fetchone(self):
                return (self.current_mode,)

            def close(self):
                self.closed = True

        class FakeConn:
            def __init__(self, current_mode: str):
                self.cursor_obj = FakeCursor(current_mode)

            def cursor(self):
                return self.cursor_obj

        # Case 1: Aiven MySQL 8.4 (STRICT_ALL_TABLES + ANSI_QUOTES) -> does NOT overwrite sql_mode
        aiven_conn = FakeConn("REAL_AS_FLOAT,PIPES_AS_CONCAT,ANSI_QUOTES,STRICT_ALL_TABLES")
        configure_dbapi_connection(aiven_conn, is_mysql=True, is_sqlite=False)
        assert aiven_conn.cursor_obj.closed is True
        assert aiven_conn.cursor_obj.executed == [
            ("SET FOREIGN_KEY_CHECKS=1", None),
            ("SELECT @@SESSION.sql_mode", None),
        ]

        # Case 2: ANSI_QUOTES without strict mode -> appends STRICT_TRANS_TABLES, keeps ANSI_QUOTES
        non_strict_ansi = FakeConn("REAL_AS_FLOAT,ANSI_QUOTES")
        configure_dbapi_connection(non_strict_ansi, is_mysql=True, is_sqlite=False)
        assert non_strict_ansi.cursor_obj.executed[-1] == (
            "SET SESSION sql_mode = %s",
            ("REAL_AS_FLOAT,ANSI_QUOTES,STRICT_TRANS_TABLES",),
        )

    def test_verify_database_startup_and_health_endpoint(self, client, tmp_path):
        # Empty DB (no users table) -> returns False cleanly
        empty_eng = create_engine(f"sqlite:///{(tmp_path / 'empty.db').as_posix()}")
        try:
            assert verify_database_startup(empty_eng) is False
        finally:
            empty_eng.dispose()

        # DB with users table -> returns True
        ready_eng = create_engine(f"sqlite:///{(tmp_path / 'ready.db').as_posix()}")
        try:
            meta = MetaData()
            Table("users", meta, Column("id", Integer, primary_key=True))
            meta.create_all(ready_eng)
            assert verify_database_startup(ready_eng) is True
        finally:
            ready_eng.dispose()

        # Unreachable DB -> catches error and returns False without crashing startup
        bad_eng = create_engine("sqlite:////nonexistent_dir_xyz/missing.db")
        try:
            assert verify_database_startup(bad_eng) is False
        finally:
            bad_eng.dispose()

        # /health endpoint remains operational
        resp = client.get("/health")
        assert resp.status_code == 200
        assert resp.json()["status"] == "ok"
