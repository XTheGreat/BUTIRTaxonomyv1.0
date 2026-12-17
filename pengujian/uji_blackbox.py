"""Pengujian black box BUTIR lewat REST API, memakai database sementara (data asli tidak disentuh).

Jalankan dari folder backend:
    venv\\Scripts\\python.exe ..\\pengujian\\uji_blackbox.py
"""
import asyncio
import os
import sys
import tempfile
import uuid
from datetime import datetime, timedelta, timezone

BACKEND = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "backend")
sys.path.insert(0, os.path.abspath(BACKEND))
# Pindah ke folder sementara agar .env, database, dan folder uploads asli tidak terpakai.
os.chdir(tempfile.mkdtemp())
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///uji.db"
# Akun admin tiruan untuk mengonfirmasi pembayaran di database sementara (sandbox).
os.environ["ADMIN_EMAILS"] = "admin.uji@example.com"

import httpx

from app.database import Base, async_session, engine
from app.main import app
from app.models.butir_soal import ButirSoal
from app.models.debat_log import DebatLog
from app.models.kisi_kisi import KisiKisi

HASIL = []


def catat(kode, skenario, harapan, respons, tambahan=True):
    lulus = respons.status_code == harapan and bool(tambahan)
    pesan = ""
    try:
        badan = respons.json()
        if isinstance(badan, dict):
            pesan = str(badan.get("kode") or badan.get("detail") or "")[:70]
    except Exception:
        pass
    HASIL.append(lulus)
    print(f"{kode} | {skenario} | {harapan} | {respons.status_code} | {'Lulus' if lulus else 'GAGAL'} | {pesan}")


async def utama():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://uji") as c:
        akun = {"nama": "Guru Uji", "email": "guru.uji@example.com", "password": "rahasia123"}
        r = await c.post("/api/auth/register", json=akun)
        catat("BB-01", "Daftar akun dengan data valid", 201, r)
        h = {"Authorization": f"Bearer {r.json()['access_token']}"}
        guru_id = uuid.UUID(r.json()["user"]["id"])
        catat("BB-02", "Daftar dengan email yang sudah dipakai", 400, await c.post("/api/auth/register", json=akun))
        for kode, nama, sandi in (("BB-03", "Sandi 7 karakter", "abc1234"), ("BB-04", "Sandi tanpa angka", "rahasiaku")):
            catat(kode, nama, 422, await c.post("/api/auth/register", json={**akun, "email": f"{kode}@example.com", "password": sandi}))
        catat("BB-05", "Login dengan data benar", 200,
              await c.post("/api/auth/login", json={"email": akun["email"], "password": akun["password"]}))
        catat("BB-06", "Login dengan sandi salah", 401,
              await c.post("/api/auth/login", json={"email": akun["email"], "password": "salah12345"}))

        teks = ("Fotosintesis berlangsung di kloroplas dan menghasilkan glukosa serta oksigen. " * 8).encode()

        async def unggah(nama_berkas, isi):
            return await c.post("/api/materi", headers=h, data={"judul": "Biologi"}, files={"file": (nama_berkas, isi)})

        r = await unggah("materi.txt", teks)
        catat("BB-07", "Unggah materi TXT valid", 201, r)
        materi_id = r.json()["id"]
        catat("BB-08", "Unggah format tidak didukung (.exe)", 400, await unggah("virus.exe", b"abc"))
        catat("BB-09", "Unggah berkas kosong", 400, await unggah("kosong.txt", b"   "))
        catat("BB-10", "Unggah berkas 10 MB + 1 byte", 413, await unggah("besar.txt", b"a" * (10 * 1024 * 1024 + 1)))

        def kisi(jumlah=1, bloom=None):
            return {"jumlah_butir": jumlah, "distribusi_bloom": bloom or {"C4": 100}, "materi_ids": [materi_id]}

        for kode, nama, harapan, badan in (
            ("BB-11", "Jumlah butir 0 (di bawah batas)", 422, kisi(0)),
            ("BB-12", "Jumlah butir 1 (batas bawah)", 201, kisi(1)),
            ("BB-13", "Jumlah butir 50 (batas atas)", 201, kisi(50)),
            ("BB-14", "Jumlah butir 51 (di atas batas)", 422, kisi(51)),
            ("BB-15", "Total distribusi Bloom 90%", 422, kisi(5, {"C4": 90})),
            ("BB-16", "Level Bloom C9", 422, kisi(5, {"C9": 100})),
        ):
            catat(kode, nama, harapan, await c.post("/api/kisi-kisi", headers=h, json=badan))
        catat("BB-17", "Buat kisi-kisi tanpa login", 401, await c.post("/api/kisi-kisi", json=kisi()))

        # Prakondisi ujian: satu butir berstatus diterima dimasukkan langsung ke database.
        async with async_session() as db:
            kk = KisiKisi(guru_id=guru_id, jumlah_butir=1, distribusi_bloom={"C4": 100})
            db.add(kk)
            await db.flush()
            butir = ButirSoal(kisi_kisi_id=kk.id, status="diterima", level_bloom="C4", pertanyaan="2 + 2 = ?",
                              pilihan={"A": "3", "B": "4", "C": "5", "D": "6"}, kunci_jawaban="B")
            db.add(butir)
            await db.commit()
            butir_id = str(butir.id)

        r = await c.post("/api/ujian", headers=h, json={"judul": "Ulangan", "butir_ids": [butir_id], "durasi_menit": 30})
        catat("BB-18", "Rakit ujian dari butir diterima", 201, r)
        ujian_id = r.json()["id"]
        kini = datetime.now(timezone.utc)
        jadwal = {"waktu_mulai": (kini - timedelta(minutes=1)).isoformat(),
                  "waktu_selesai": (kini + timedelta(hours=1)).isoformat()}
        terbalik = {"waktu_mulai": jadwal["waktu_selesai"], "waktu_selesai": jadwal["waktu_mulai"]}
        catat("BB-19", "Terbitkan dengan waktu selesai sebelum mulai", 400,
              await c.post(f"/api/ujian/{ujian_id}/terbitkan", headers=h, json=terbalik))
        r = await c.post(f"/api/ujian/{ujian_id}/terbitkan", headers=h, json=jadwal)
        catat("BB-20", "Terbitkan ujian dengan jadwal valid", 200, r, r.json().get("kode_akses"))
        kode_akses = r.json()["kode_akses"]

        catat("BB-21", "Siswa masuk dengan kode salah", 404,
              await c.post("/api/siswa/masuk", json={"kode_akses": "SALAH123", "nama_siswa": "Budi"}))
        r = await c.post("/api/siswa/masuk", json={"kode_akses": kode_akses, "nama_siswa": "Budi"})
        catat("BB-22", "Siswa masuk dengan kode benar", 200, r)
        hs = {"X-Peserta-Token": r.json()["token_peserta"]}
        catat("BB-23", "Nama yang sama dari perangkat lain", 409,
              await c.post("/api/siswa/masuk", json={"kode_akses": kode_akses, "nama_siswa": "Budi"}))

        dasar = f"/api/siswa/ujian/{kode_akses}"
        p = {"nama_siswa": "Budi"}
        r = await c.get(f"{dasar}/soal", headers=hs, params=p)
        catat("BB-24", "Siswa membuka soal; kunci jawaban tidak ikut terkirim", 200, r, "kunci_jawaban" not in r.text)
        catat("BB-25", "Lihat hasil sebelum mengumpulkan", 403, await c.get(f"{dasar}/hasil", headers=hs, params=p))
        catat("BB-26", "Jawab dengan pilihan Z (tidak ada)", 422,
              await c.post(f"{dasar}/jawab", headers=hs, params=p, json={"butir_id": butir_id, "jawaban_pilihan": "Z"}))
        catat("BB-27", "Simpan jawaban B", 200,
              await c.post(f"{dasar}/jawab", headers=hs, params=p, json={"butir_id": butir_id, "jawaban_pilihan": "B"}))
        catat("BB-28", "Kumpulkan ujian", 200, await c.post(f"{dasar}/submit", headers=hs, params=p))
        catat("BB-29", "Ubah jawaban setelah dikumpulkan", 400,
              await c.post(f"{dasar}/jawab", headers=hs, params=p, json={"butir_id": butir_id, "jawaban_pilihan": "A"}))
        r = await c.get(f"{dasar}/hasil", headers=hs, params=p)
        catat("BB-30", "Lihat hasil; skor 100", 200, r, r.json().get("skor") == 100)

        # Transaksi marketplace (sandbox: database sementara, tidak ada uang sungguhan).
        async def daftar(nama, email):
            r = await c.post("/api/auth/register", json={"nama": nama, "email": email, "password": "rahasia123"})
            return {"Authorization": f"Bearer {r.json()['access_token']}"}

        pembeli = await daftar("Guru Pembeli", "pembeli.uji@example.com")
        admin = await daftar("Admin Uji", "admin.uji@example.com")
        listing = {"judul": "Bank Soal Uji", "harga_rp": 10000, "butir_ids": [butir_id]}
        catat("BB-31", "Menjual dengan harga negatif", 422,
              await c.post("/api/marketplace/listing", headers=h, json={**listing, "harga_rp": -1}))
        r = await c.post("/api/marketplace/listing", headers=h, json=listing)
        catat("BB-32", "Menjual bank soal Rp10.000", 201, r)
        beli = f"/api/marketplace/listing/{r.json()['id']}/beli"
        catat("BB-33", "Membeli bank soal sendiri", 409, await c.post(beli, headers=h))
        r = await c.post(beli, headers=pembeli)
        t = r.json()
        catat("BB-34", "Membeli; menunggu pembayaran, komisi Rp1.000", 201, r,
              (t.get("status"), t.get("komisi_rp"), t.get("pendapatan_penjual_rp")) == ("menunggu_pembayaran", 1000, 9000))
        catat("BB-35", "Membeli bank soal yang sama lagi", 409, await c.post(beli, headers=pembeli))
        konfirmasi = f"/api/marketplace/transaksi/{t['id']}/konfirmasi"
        catat("BB-36", "Konfirmasi pembayaran oleh bukan admin", 403, await c.put(konfirmasi, headers=pembeli))
        r = await c.put(konfirmasi, headers=admin)
        catat("BB-37", "Konfirmasi pembayaran oleh admin", 200, r, r.json().get("status") == "selesai")
        catat("BB-38", "Konfirmasi ulang transaksi selesai", 409, await c.put(konfirmasi, headers=admin))

        # Menu sidebar lain. Prakondisi: butir dengan berbagai status dimasukkan ke database uji.
        r = await c.post("/api/auth/register",
                         json={"nama": "Guru Menu", "email": "menu.uji@example.com", "password": "rahasia123"})
        hm = {"Authorization": f"Bearer {r.json()['access_token']}"}
        async with async_session() as db:
            kk = KisiKisi(guru_id=uuid.UUID(r.json()["user"]["id"]), jumlah_butir=5, distribusi_bloom={"C4": 100})
            db.add(kk)
            await db.flush()

            def butir_baru(status, **lain):
                b = ButirSoal(kisi_kisi_id=kk.id, status=status, level_bloom="C4", pertanyaan=f"Soal {status}?",
                              pilihan={"A": "1", "B": "2", "C": "3", "D": "4"}, kunci_jawaban="A", **lain)
                db.add(b)
                return b

            ditandai, tertunda = butir_baru("ditandai"), butir_baru("tertunda")
            ditolak, diterima = butir_baru("ditolak", ronde_saat_ini=2), butir_baru("diterima")
            await db.flush()
            for agen, isi in (
                ("penyusun", {"pertanyaan": "Draf ronde 1?", "pilihan": {"A": "1", "B": "2"}, "kunci_jawaban": "A"}),
                ("arbiter", {"verdict": "revisi"}),
            ):
                db.add(DebatLog(butir_id=ditolak.id, percobaan_ke=ditolak.percobaan_ke, ronde=1, agen=agen,
                                output_json=isi))
            await db.commit()
            id_tandai, id_tunda, id_tolak, id_terima = (str(x.id) for x in (ditandai, tertunda, ditolak, diterima))

        def berisi(respons, *ids):
            return sorted(x["id"] for x in respons.json()) == sorted(ids)

        r = await c.get("/api/butir", headers=hm)
        catat("BB-46", "Dashboard: ringkasan butir milik sendiri", 200, r,
              berisi(r, id_tandai, id_tunda, id_tolak, id_terima))
        r = await c.get("/api/butir?status=ditandai", headers=hm)
        catat("BB-47", "Butir Ditandai: hanya status ditandai", 200, r, berisi(r, id_tandai))
        catat("BB-48", "Butir Ditandai: kunci jawaban E", 422,
              await c.patch(f"/api/butir/{id_tandai}", headers=hm, json={"kunci_jawaban": "E"}))
        r = await c.patch(f"/api/butir/{id_tandai}", headers=hm, json={"status": "diterima"})
        catat("BB-49", "Butir Ditandai: guru menerima butir", 200, r, r.json().get("status") == "diterima")
        r = await c.get("/api/butir/tertunda", headers=hm)
        catat("BB-50", "Butir Tertunda: daftar", 200, r, berisi(r, id_tunda))
        catat("BB-51", "Butir Tertunda: ulangi butir yang bukan tertunda", 409,
              await c.post(f"/api/butir/{id_terima}/retry", headers=hm))
        catat("BB-52", "Butir Tertunda: hentikan butir yang tidak diproses", 409,
              await c.post(f"/api/butir/{id_terima}/stop", headers=hm))

        r = await c.get("/api/bank-soal", headers=hm)
        catat("BB-53", "Bank Soal: hanya butir diterima", 200, r, berisi(r, id_terima, id_tandai))
        r = await c.get("/api/bank-soal/export?format=json", headers=hm)
        catat("BB-54", "Bank Soal: ekspor JSON", 200, r, len(r.json()) == 2)
        catat("BB-55", "Bank Soal: ekspor format xlsx", 400,
              await c.get("/api/bank-soal/export?format=xlsx", headers=hm))

        rakit = {"jumlah_butir": 2, "distribusi_bloom": {"C4": 100}}
        r = await c.post("/api/ujian/rakit-otomatis", headers=hm, json=rakit)
        catat("BB-56", "Rakit Ujian: rakit otomatis 2 butir C4", 200, r, len(r.json().get("butir_ids", [])) == 2)
        catat("BB-57", "Rakit Ujian: total distribusi 80%", 422,
              await c.post("/api/ujian/rakit-otomatis", headers=hm, json={**rakit, "distribusi_bloom": {"C4": 80}}))
        catat("BB-58", "Bank Soal: hapus butir", 200, await c.delete(f"/api/bank-soal/{id_tandai}", headers=hm))

        catat("BB-59", "Paket & Pemakaian: ringkasan sendiri", 200, await c.get("/api/paket/saya", headers=hm))
        catat("BB-60", "Paket: guru biasa membuka daftar pengguna", 403,
              await c.get("/api/paket/pengguna", headers=hm))
        id_menu = (await c.get("/api/paket/pengguna", headers=admin)).json()[-1]["id"]
        catat("BB-61", "Paket: admin memberi paket tidak dikenal", 422,
              await c.put(f"/api/paket/pengguna/{id_menu}", headers=admin, json={"paket": "emas"}))

        catat("BB-62", "Log LLM: daftar berhalaman", 200, await c.get("/api/log-llm/halaman", headers=hm))
        catat("BB-63", "Log LLM: limit 0", 422, await c.get("/api/log-llm/halaman?limit=0", headers=hm))
        r = await c.get("/api/log-llm/ringkasan", headers=hm)
        catat("BB-64", "Log LLM: konfigurasi model disembunyikan dari guru", 200, r, r.json().get("penugasan") == [])

        r = await c.get("/api/butir/diterima", headers=hm)
        catat("BB-65", "Riwayat Diterima: hanya butir diterima", 200, r, berisi(r, id_terima))
        r = await c.get("/api/butir/ditolak", headers=hm)
        catat("BB-66", "Riwayat Ditolak: hanya butir ditolak", 200, r, berisi(r, id_tolak))

        arsip = {"butir_id": id_tolak, "ronde": 1}
        r = await c.post("/api/arsip", headers=hm, json=arsip)
        catat("BB-67", "Arsip Soal: arsipkan draf ronde 1", 201, r)
        id_arsip = r.json()["id"]
        catat("BB-68", "Arsip Soal: arsipkan ronde yang sama lagi", 409,
              await c.post("/api/arsip", headers=hm, json=arsip))
        catat("BB-69", "Arsip Soal: arsipkan ronde terakhir", 409,
              await c.post("/api/arsip", headers=hm, json={**arsip, "ronde": 2}))
        r = await c.get("/api/arsip", headers=hm)
        catat("BB-70", "Arsip Soal: daftar", 200, r, berisi(r, id_arsip))
        catat("BB-71", "Arsip Soal: hapus", 204, await c.delete(f"/api/arsip/{id_arsip}", headers=hm))

        # Keamanan dan batas nilai. Harapan di sini adalah perilaku yang seharusnya; GAGAL = temuan.
        for _ in range(10):
            r = await c.post("/api/auth/login", json={"email": akun["email"], "password": "salah12345"})
        catat("BB-73", "Percobaan ke-10 login dengan sandi salah dibatasi", 429, r)
        for i in range(10):
            r = await c.post("/api/siswa/masuk", json={"kode_akses": f"TEBAK{i:03d}", "nama_siswa": "Budi"})
        catat("BB-74", "Percobaan ke-10 menebak kode akses dibatasi", 429, r)
        catat("BB-75", "Rakit ujian tanpa butir", 422,
              await c.post("/api/ujian", headers=h, json={"judul": "Kosong", "butir_ids": [], "durasi_menit": 30}))
        catat("BB-76", "Rakit ujian dengan durasi 0 menit", 422,
              await c.post("/api/ujian", headers=h, json={"judul": "Nol", "butir_ids": [butir_id], "durasi_menit": 0}))

    await engine.dispose()
    print(f"TOTAL {len(HASIL)} lulus {sum(HASIL)} gagal {len(HASIL) - sum(HASIL)}")


asyncio.run(utama())
