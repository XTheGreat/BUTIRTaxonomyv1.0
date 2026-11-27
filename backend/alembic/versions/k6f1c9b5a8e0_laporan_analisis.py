from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "k6f1c9b5a8e0"
down_revision: Union[str, None] = "j5e0b8a4f7d9"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "laporan_analisis",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column(
            "paket_ujian_id",
            sa.Uuid(),
            sa.ForeignKey("paket_ujian.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("isi", sa.JSON(), nullable=False),
        sa.Column("disimpan_pada", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index(
        "ix_laporan_analisis_paket_ujian_id", "laporan_analisis", ["paket_ujian_id"], unique=True
    )


def downgrade() -> None:
    op.drop_index("ix_laporan_analisis_paket_ujian_id", table_name="laporan_analisis")
    op.drop_table("laporan_analisis")
