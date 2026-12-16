"""nfc tags offer several tasks

Moves NfcTag's single `task_id` into a `nfc_tag_tasks` join table (with a
`position` for the admin's chosen order), so one tag ("Laundry") can offer
several tasks. Every existing tag keeps its one task as position 0, so the
stickers already written behave exactly as before.

Revision ID: c3017b207e80
Revises: b5e2c7a91d04
Create Date: 2026-12-16 16:24:52.056317

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "c3017b207e80"
down_revision: str | Sequence[str] | None = "b5e2c7a91d04"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "nfc_tag_tasks",
        sa.Column("tag_id", sa.Integer(), nullable=False),
        sa.Column("task_id", sa.Integer(), nullable=False),
        sa.Column("position", sa.Integer(), server_default="0", nullable=False),
        sa.ForeignKeyConstraint(["tag_id"], ["nfc_tags.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["task_id"], ["tasks.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("tag_id", "task_id"),
    )
    op.create_index(
        op.f("ix_nfc_tag_tasks_task_id"), "nfc_tag_tasks", ["task_id"], unique=False
    )
    op.execute(
        "INSERT INTO nfc_tag_tasks (tag_id, task_id, position) "
        "SELECT id, task_id, 0 FROM nfc_tags"
    )
    op.drop_constraint(op.f("nfc_tags_task_id_fkey"), "nfc_tags", type_="foreignkey")
    op.drop_column("nfc_tags", "task_id")


def downgrade() -> None:
    """Downgrade schema. Lossy: a tag keeps only its first task, and a tag
    with no tasks left is deleted (the old schema required one)."""
    op.add_column("nfc_tags", sa.Column("task_id", sa.Integer(), nullable=True))
    op.execute(
        "UPDATE nfc_tags SET task_id = ("
        "  SELECT ntt.task_id FROM nfc_tag_tasks ntt"
        "  WHERE ntt.tag_id = nfc_tags.id"
        "  ORDER BY ntt.position, ntt.task_id LIMIT 1"
        ")"
    )
    op.execute("DELETE FROM nfc_tags WHERE task_id IS NULL")
    op.alter_column("nfc_tags", "task_id", nullable=False)
    op.create_foreign_key(
        op.f("nfc_tags_task_id_fkey"),
        "nfc_tags",
        "tasks",
        ["task_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.drop_index(op.f("ix_nfc_tag_tasks_task_id"), table_name="nfc_tag_tasks")
    op.drop_table("nfc_tag_tasks")
