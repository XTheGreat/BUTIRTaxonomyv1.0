import uuid
from datetime import datetime, timezone
from sqlalchemy import ForeignKey, Uuid
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base, JSONType, UTCDateTime


class LaporanAnalisis(Base):
    """Snapshot terakhir laporan analisis butir satu paket ujian (satu baris per paket)."""

    __tablename__ = "laporan_analisis"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    paket_ujian_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("paket_ujian.id", ondelete="CASCADE"), unique=True, index=True
    )
    isi: Mapped[dict] = mapped_column(JSONType, default=dict)
    disimpan_pada: Mapped[datetime] = mapped_column(
        UTCDateTime, default=lambda: datetime.now(timezone.utc)
    )
