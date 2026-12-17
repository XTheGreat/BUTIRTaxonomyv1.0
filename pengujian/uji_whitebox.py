"""Pengujian white box (basis path) untuk tiga fungsi backend BUTIR. Tidak memanggil layanan luar.

Jalankan dari folder backend:
    venv\\Scripts\\python.exe ..\\pengujian\\uji_whitebox.py
"""
import json
import os
import sys
import tempfile

BACKEND = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "backend")
sys.path.insert(0, os.path.abspath(BACKEND))
os.chdir(tempfile.mkdtemp())
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///uji.db"

from app.config import get_settings
from app.services.agents.base import extract_json
from app.services.agents.orchestrator import distribute_bloom_levels
from app.services.agents.penyedia import PenyediaTidakTersedia, pilih_penyedia

HASIL = []


def uji(kode, jalur, fungsi, harapan):
    try:
        aktual = fungsi()
    except Exception as e:
        aktual = type(e).__name__
    lulus = aktual == harapan
    HASIL.append(lulus)
    print(f"{kode} | {jalur} | harapan={harapan} | aktual={aktual} | {'Lulus' if lulus else 'GAGAL'}")


s = get_settings()


def pilih(peran="kritikus", fast="k", nvidia="n", strict=False):
    s.PROVIDER_PRIMER, s.PROVIDER_SEKUNDER = "fastrouter", "nvidia"
    s.FASTROUTER_API_KEY, s.NVIDIA_API_KEY, s.STRICT_DUA_PENYEDIA = fast, nvidia, strict
    p = pilih_penyedia(peran)
    return (p.provider, p.fallback)


uji("WB-A1", "peran tidak dikenal", lambda: pilih(peran="juri"), "PenyediaTidakTersedia")
uji("WB-A2", "kunci penyedia utama ada", lambda: pilih(), ("fastrouter", False))
uji("WB-A3", "kunci kosong, mode ketat", lambda: pilih(fast="", strict=True), "PenyediaTidakTersedia")
uji("WB-A4", "kunci kosong, dialihkan", lambda: pilih(fast=""), ("nvidia", True))
uji("WB-A5", "kedua kunci kosong", lambda: pilih(fast="", nvidia=""), "PenyediaTidakTersedia")

uji("WB-B0", "dictionary kosong dan jumlah 0, kedua loop dilewati", lambda: distribute_bloom_levels(0, {}), [])
uji("WB-B1", "dictionary kosong, masuk loop while",lambda: distribute_bloom_levels(1, {}), "IndexError")
uji("WB-B2", "satu level (cabang if)", lambda: distribute_bloom_levels(2, {"C4": 100}), ["C4", "C4"])
uji("WB-B3", "dua level (cabang else lalu if)", lambda: distribute_bloom_levels(4, {"C2": 50, "C4": 50}),
    ["C2", "C2", "C4", "C4"])
uji("WB-B4", "pembulatan berlebih dipotong", lambda: distribute_bloom_levels(3, {"C1": 50, "C2": 50, "C3": 0}),
    ["C1", "C1", "C2"])

uji("WB-C1", "JSON murni", lambda: extract_json('{"a": 1}'), {"a": 1})
uji("WB-C2", "JSON dalam blok kode", lambda: extract_json('Hasil:\n```json\n{"a": 2}\n```'), {"a": 2})
uji("WB-C3", "blok kode rusak, lalu blok kode valid", lambda: extract_json('```\nx\n```\n```json\n{"a": 3}\n```'), {"a": 3})
uji("WB-C4", "JSON diapit kalimat", lambda: extract_json('Jawaban saya {"a": 4} selesai'), {"a": 4})
uji("WB-C5", "tanpa kurung kurawal", lambda: extract_json("tidak ada json"), "JSONDecodeError")
uji("WB-C6", "kurung kurawal berisi teks rusak", lambda: extract_json("lihat {bukan json} ya"), "JSONDecodeError")

print(f"TOTAL {len(HASIL)} lulus {sum(HASIL)} gagal {len(HASIL) - sum(HASIL)}")
