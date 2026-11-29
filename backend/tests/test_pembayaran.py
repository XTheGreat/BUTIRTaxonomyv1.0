"""Pembayaran marketplace lewat Midtrans sandbox. Midtrans ditiru; tidak ada panggilan ke luar."""
import asyncio
import hashlib
import os
import tempfile
import uuid

os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///" + os.path.join(tempfile.mkdtemp(), "uji_bayar.db")

import httpx

from app.config import get_settings
from app.database import Base, async_session, engine
from app.main import app
from app.models.butir_soal import ButirSoal
from app.models.kisi_kisi import KisiKisi
from app.services import midtrans

KUNCI = "SB-Mid-server-uji"
status_midtrans: dict = {}
order_dibuat: list = []


async def tiruan(metode, url, **argumen):
    assert "sandbox.midtrans.com" in url, url
    if metode == "POST":
        order_id = argumen["json"]["transaction_details"]["order_id"]
        assert order_id not in order_dibuat and len(order_id) <= 50, "Midtrans menolak order_id yang dipakai ulang"
        order_dibuat.append(order_id)
        return {"redirect_url": f"https://app.sandbox.midtrans.com/snap/v4/redirection/{len(order_dibuat)}"}
    return status_midtrans


def notifikasi(order_id, status, jumlah="10000.00", kunci=KUNCI):
    tanda = hashlib.sha512(f"{order_id}200{jumlah}{kunci}".encode()).hexdigest()
    return {"order_id": order_id, "status_code": "200", "gross_amount": jumlah,
            "transaction_status": status, "signature_key": tanda}


async def _jalankan():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://uji") as c:
        async def daftar(nama):
            r = await c.post("/api/auth/register",
                             json={"nama": nama, "email": f"{nama.lower()}@example.com", "password": "rahasia123"})
            return {"Authorization": f"Bearer {r.json()['access_token']}"}, uuid.UUID(r.json()["user"]["id"])

        h_jual, id_jual = await daftar("Penjual")
        async with async_session() as db:
            kk = KisiKisi(guru_id=id_jual, jumlah_butir=1, distribusi_bloom={"C4": 100})
            db.add(kk)
            await db.flush()
            butir = ButirSoal(kisi_kisi_id=kk.id, status="diterima", level_bloom="C4", pertanyaan="2 + 2 = ?",
                              pilihan={"A": "3", "B": "4"}, kunci_jawaban="B")
            db.add(butir)
            await db.commit()
            butir_id = str(butir.id)
        r = await c.post("/api/marketplace/listing", headers=h_jual,
                         json={"judul": "Bank Uji", "harga_rp": 10000, "butir_ids": [butir_id]})
        listing = r.json()["id"]

        async def pesan(nama):
            h, _ = await daftar(nama)
            r = await c.post(f"/api/marketplace/listing/{listing}/beli", headers=h)
            return h, r.json()["id"]

        async def jumlah_soal(h):
            return len((await c.get("/api/bank-soal", headers=h)).json())

        h, tid = await pesan("Pembeli")
        dasar = f"/api/marketplace/transaksi/{tid}"

        get_settings().MIDTRANS_SERVER_KEY = ""
        assert (await c.get("/api/marketplace/transaksi/saya", headers=h)).json()["bayar_online"] is False
        assert (await c.post(f"{dasar}/bayar", headers=h)).status_code == 503

        get_settings().MIDTRANS_SERVER_KEY = KUNCI
        midtrans._minta = tiruan
        assert (await c.get("/api/marketplace/transaksi/saya", headers=h)).json()["bayar_online"] is True
        r = await c.post(f"{dasar}/bayar", headers=h)
        assert r.status_code == 200 and "sandbox.midtrans.com" in r.json()["redirect_url"], r.text
        assert (await c.post(f"{dasar}/bayar", headers=h_jual)).status_code == 404, "hanya pembeli"

        status_midtrans.update(status_code="404")
        assert (await c.post(f"{dasar}/cek-status", headers=h)).json()["status"] == "menunggu_pembayaran"
        status_midtrans.update(transaction_status="settlement", gross_amount="1.00")
        assert (await c.post(f"{dasar}/cek-status", headers=h)).json()["status"] == "menunggu_pembayaran", "jumlah beda"
        assert await jumlah_soal(h) == 0

        url = "/api/marketplace/midtrans/notifikasi"
        assert (await c.post(url, json=notifikasi(tid, "settlement", kunci="salah"))).status_code == 403
        assert await jumlah_soal(h) == 0
        for _ in range(2):  # notifikasi ganda tidak boleh menyalin butir dua kali
            assert (await c.post(url, json=notifikasi(tid, "settlement"))).status_code == 200
        assert await jumlah_soal(h) == 1
        assert (await c.post(f"{dasar}/bayar", headers=h)).status_code == 409

        h2, tid2 = await pesan("Kedua")
        status_midtrans.update(transaction_status="settlement", gross_amount="10000.00")
        r = await c.post(f"/api/marketplace/transaksi/{tid2}/cek-status", headers=h2)
        assert r.json()["status"] == "selesai" and await jumlah_soal(h2) == 1

        # Pembayaran gagal: pesanan tetap bisa dibayar lagi dengan order_id baru.
        h3, tid3 = await pesan("Ketiga")
        dasar3 = f"/api/marketplace/transaksi/{tid3}"
        status_midtrans.clear()
        status_midtrans.update(status_code="404")
        pertama = (await c.post(f"{dasar3}/bayar", headers=h3)).json()["redirect_url"]
        assert (await c.post(f"{dasar3}/bayar", headers=h3)).json()["redirect_url"] == pertama, "halaman dipakai ulang"
        status_midtrans.update(status_code="201", transaction_status="pending")
        assert (await c.post(f"{dasar3}/bayar", headers=h3)).json()["redirect_url"] == pertama, "masih menunggu"

        for status in ("deny", "expire", "cancel", "failure"):
            await asyncio.sleep(1.1)  # order_id memuat waktu dalam detik
            sebelumnya = order_dibuat[-1]
            status_midtrans.update(status_code="200", transaction_status=status)
            assert (await c.post(url, json=notifikasi(sebelumnya, status))).status_code == 200
            r = (await c.post(f"{dasar3}/cek-status", headers=h3)).json()
            assert r["status"] == "menunggu_pembayaran" and r["pembayaran"] == "gagal", r
            r = await c.post(f"{dasar3}/bayar", headers=h3)
            assert r.status_code == 200 and order_dibuat[-1] != sebelumnya, (status, r.text)

        # Percobaan lama yang ternyata lunas tetap dikenali lewat notifikasi.
        assert (await c.post(url, json=notifikasi(order_dibuat[-2], "settlement"))).status_code == 200
        assert await jumlah_soal(h3) == 1

    await engine.dispose()
    print("Semua tes pembayaran lulus.")


asyncio.run(_jalankan())
