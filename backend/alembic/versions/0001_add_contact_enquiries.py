"""Add contact_enquiries table for public contact form.

Revision ID: 0001_add_contact_enquiries
Revises:
Create Date: 2026-12-12
"""
from __future__ import annotations

from alembic import op
import sqlalchemy as sa


revision = "0001_add_contact_enquiries"
down_revision = "0000_initial_schema"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "contact_enquiries",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("name", sa.String(length=150), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("phone", sa.String(length=40), nullable=True),
        sa.Column("subject", sa.String(length=100), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column(
            "status",
            sa.Enum("new", "in_progress", "resolved", name="enquirystatus"),
            nullable=False,
        ),
        sa.Column("admin_response", sa.Text(), nullable=True),
        sa.Column("responded_by_id", sa.Integer(), nullable=True),
        sa.Column("responded_at", sa.String(length=30), nullable=True),
        sa.Column("created_at", sa.String(length=30), nullable=True),
        sa.Column("updated_at", sa.String(length=30), nullable=True),
        sa.ForeignKeyConstraint(["responded_by_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_contact_enquiries_email", "contact_enquiries", ["email"], unique=False)
    op.create_index("ix_contact_enquiries_subject", "contact_enquiries", ["subject"], unique=False)
    op.create_index("ix_contact_enquiries_status", "contact_enquiries", ["status"], unique=False)
    op.create_index(
        "ix_contact_enquiries_status_created",
        "contact_enquiries",
        ["status", "created_at"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_contact_enquiries_status_created", table_name="contact_enquiries")
    op.drop_index("ix_contact_enquiries_status", table_name="contact_enquiries")
    op.drop_index("ix_contact_enquiries_subject", table_name="contact_enquiries")
    op.drop_index("ix_contact_enquiries_email", table_name="contact_enquiries")
    op.drop_table("contact_enquiries")
