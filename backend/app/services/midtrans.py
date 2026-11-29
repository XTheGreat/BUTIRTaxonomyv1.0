"""Pembayaran Midtrans Snap, khusus mode sandbox (uji coba, tanpa uang sungguhan)."""
import hashlib
import hmac
import time
import uuid

import httpx

from app.config import get_settings
from app.core.galat import Galat

# Alamat sengaja dikunci ke sandbox: key produksi akan ditolak Midtrans, bukan menarik uang.
URL_SNAP = "https://app.sandbox.midtrans.com/snap/v1/transactions"
URL_API = "https://api.sandbox.midtrans.com"
# Halaman Snap yang belum dipakai kedaluwarsa setelah 24 jam.
UMUR_HALAMAN_DETIK = 23 * 3600


def aktif() -> bool:
    return bool(get_settings().MIDTRANS_SERVER_KEY)


def _kunci() -> str:
    if not aktif():
        raise Galat(503, "marketplace_gateway_belum_aktif", "Pembayaran online belum diaktifkan")
    return get_settings().MIDTRANS_SERVER_KEY


async def _minta(metode: str, url: str, **argumen) -> dict:
    kunci = _kunci()
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            r = await client.request(
                metode, url, auth=(kunci, ""), headers={"Accept": "application/json"}, **argumen
            )
        data = r.json()
    except (httpx.HTTPError, ValueError):
        raise Galat(502, "marketplace_gateway_gagal", "Layanan pembayaran tidak bisa dihubungi. Coba lagi.")
    if r.status_code >= 400:
        raise Galat(502, "marketplace_gateway_gagal", "Layanan pembayaran tidak bisa dihubungi. Coba lagi.")
    return data


def order_id_baru(transaksi_id: uuid.UUID) -> str:
    return f"{transaksi_id.hex}-{int(time.time())}"


def transaksi_dari_order_id(order_id: str) -> uuid.UUID:
    """Kebalikan order_id_baru; juga menerima order_id lama berupa UUID utuh."""
    return uuid.UUID(order_id if len(order_id) == 36 else order_id.split("-")[0])


def halaman_masih_berlaku(order_id: str) -> bool:
    dibuat = order_id.rpartition("-")[2]
    return len(order_id) != 36 and dibuat.isdigit() and time.time() - int(dibuat) < UMUR_HALAMAN_DETIK


async def buat_halaman_bayar(order_id: str, jumlah_rp: int) -> str:
    """Membuat transaksi Snap dan mengembalikan alamat halaman bayarnya."""
    data = await _minta("POST", URL_SNAP, json={"transaction_details": {"order_id": order_id, "gross_amount": jumlah_rp}})
    alamat = data.get("redirect_url")
    if not alamat:
        raise Galat(502, "marketplace_gateway_gagal", "Layanan pembayaran tidak bisa dihubungi. Coba lagi.")
    return alamat


async def ambil_status(order_id: str) -> dict:
    # Transaksi yang belum memilih metode bayar dijawab Midtrans dengan status_code "404" di badan.
    return await _minta("GET", f"{URL_API}/v2/{order_id}/status")


def tanda_tangan_sah(data: dict) -> bool:
    mentah = "".join(str(data.get(k, "")) for k in ("order_id", "status_code", "gross_amount")) + _kunci()
    harapan = hashlib.sha512(mentah.encode()).hexdigest()
    return hmac.compare_digest(harapan, str(data.get("signature_key", "")))


def keputusan(data: dict, harga_rp: int) -> str:
    """Menerjemahkan status Midtrans menjadi "lunas", "gagal", atau "menunggu"."""
    status = data.get("transaction_status")
    if status == "settlement" or (status == "capture" and data.get("fraud_status", "accept") == "accept"):
        try:
            jumlah = float(data.get("gross_amount", 0))
        except (TypeError, ValueError):
            return "menunggu"
        return "lunas" if jumlah == harga_rp else "menunggu"
    if status in ("expire", "cancel", "deny", "failure"):
        return "gagal"
    return "menunggu"
