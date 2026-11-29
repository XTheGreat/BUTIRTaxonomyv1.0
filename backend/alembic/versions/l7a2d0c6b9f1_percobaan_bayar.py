"""percobaan bayar online marketplace

Revision ID: l7a2d0c6b9f1
Revises: k6f1c9b5a8e0
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "l7a2d0c6b9f1"
down_revision: Union[str, None] = "k6f1c9b5a8e0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("transaksi_marketplace", sa.Column("order_id_gateway", sa.String(50), nullable=True))
    op.add_column("transaksi_marketplace", sa.Column("url_bayar", sa.String(255), nullable=True))


def downgrade() -> None:
    op.drop_column("transaksi_marketplace", "url_bayar")
    op.drop_column("transaksi_marketplace", "order_id_gateway")
