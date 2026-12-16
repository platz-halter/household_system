"""nfc taken over from on todos

Remembers who held a Board todo that an NFC tap took over and completed,
so undoing that completion can hand it back.

Revision ID: 8585ee5b1956
Revises: c3017b207e80
Create Date: 2026-12-16 17:17:58.952236

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "8585ee5b1956"
down_revision: str | Sequence[str] | None = "c3017b207e80"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column(
        "todo_items",
        sa.Column("nfc_taken_over_from_id", sa.Integer(), nullable=True),
    )
    op.create_foreign_key(
        "todo_items_nfc_taken_over_from_id_fkey",
        "todo_items",
        "household_users",
        ["nfc_taken_over_from_id"],
        ["id"],
        ondelete="SET NULL",
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_constraint(
        "todo_items_nfc_taken_over_from_id_fkey", "todo_items", type_="foreignkey"
    )
    op.drop_column("todo_items", "nfc_taken_over_from_id")
