"""Add counsellor_availability and counsellor_unavailable_dates tables.

Revision ID: 0002_add_counsellor_availability
Revises: 0001_add_contact_enquiries
Create Date: 2026-12-12
"""
from __future__ import annotations

from alembic import op
import sqlalchemy as sa


revision = "0002_add_counsellor_availability"
down_revision = "0001_add_contact_enquiries"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "counsellor_availability",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("counsellor_id", sa.Integer(), nullable=False),
        sa.Column("day_of_week", sa.Integer(), nullable=False),
        sa.Column(
            "period",
            sa.Enum("morning", "afternoon", "evening", name="availabilityperiod"),
            nullable=False,
        ),
        sa.Column("start_time", sa.String(length=5), nullable=False),
        sa.Column("end_time", sa.String(length=5), nullable=False),
        sa.Column("is_enabled", sa.Boolean(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("timezone", sa.String(length=64), nullable=False),
        sa.Column("created_at", sa.String(length=30), nullable=True),
        sa.Column("updated_at", sa.String(length=30), nullable=True),
        sa.ForeignKeyConstraint(["counsellor_id"], ["counsellor_profiles.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("counsellor_id", "day_of_week", "period", name="uq_counsellor_day_period"),
    )
    op.create_index(
        "ix_counsellor_availability_counsellor_id",
        "counsellor_availability",
        ["counsellor_id"],
        unique=False,
    )
    op.create_index(
        "ix_counsellor_availability_lookup",
        "counsellor_availability",
        ["counsellor_id", "day_of_week", "is_active"],
        unique=False,
    )

    op.create_table(
        "counsellor_unavailable_dates",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("counsellor_id", sa.Integer(), nullable=False),
        sa.Column("unavailable_date", sa.String(length=10), nullable=False),
        sa.Column("reason", sa.String(length=255), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.String(length=30), nullable=True),
        sa.Column("updated_at", sa.String(length=30), nullable=True),
        sa.ForeignKeyConstraint(["counsellor_id"], ["counsellor_profiles.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("counsellor_id", "unavailable_date", name="uq_counsellor_unavailable_date"),
    )
    op.create_index(
        "ix_counsellor_unavailable_dates_counsellor_id",
        "counsellor_unavailable_dates",
        ["counsellor_id"],
        unique=False,
    )
    op.create_index(
        "ix_counsellor_unavailable_dates_unavailable_date",
        "counsellor_unavailable_dates",
        ["unavailable_date"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_counsellor_unavailable_dates_unavailable_date", table_name="counsellor_unavailable_dates")
    op.drop_index("ix_counsellor_unavailable_dates_counsellor_id", table_name="counsellor_unavailable_dates")
    op.drop_table("counsellor_unavailable_dates")
    op.drop_index("ix_counsellor_availability_lookup", table_name="counsellor_availability")
    op.drop_index("ix_counsellor_availability_counsellor_id", table_name="counsellor_availability")
    op.drop_table("counsellor_availability")
