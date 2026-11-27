// [UI] HALAMAN · BANK SOAL (/bank-soal)
"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch, unduhBerkas } from "@/lib/api";
import { ButirSoal } from "@/lib/types";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import BloomChip from "@/components/ui/BloomChip";
import EmptyState from "@/components/ui/EmptyState";
import { Lock } from "lucide-react";
import MathText from "@/components/ui/MathText";
import EditButirDialog from "@/components/ui/EditButirDialog";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EksporDialog, { FormatEkspor } from "@/components/ui/EksporDialog";
import KelompokLipat, { useBukaTutup } from "@/components/ui/KelompokLipat";
import { KelompokBank, kelompokkan } from "@/lib/kelompokBank";
import { useTeks } from "@/lib/teks";
import { susunNomorHalaman } from "@/lib/pagination";

const KISI_KISI_PER_HALAMAN = 11;

export default function BankSoalPage() {
  const t = useTeks().telaah;
  const [butirList, setButirList] = useState<ButirSoal[]>([]);
  const [kelompokList, setKelompokList] = useState<KelompokBank[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<ButirSoal | null>(null);
  const [pesanHapus, setPesanHapus] = useState("");
  const [hapusTarget, setHapusTarget] = useState<{ id: string; paketAktif: { id: string; judul: string }[] | null } | null>(null);
  const [menghapus, setMenghapus] = useState(false);
  const [dialogEkspor, setDialogEkspor] = useState(false);
  const [mengekspor, setMengekspor] = useState<"pdf" | "docx" | "json" | null>(null);
  const [halaman, setHalaman] = useState(1);

  async function loadBank() {
    try {
      const [data, kelompok] = await Promise.all([apiFetch("/api/bank-soal"), apiFetch("/api/bank-soal/kelompok")]);
      setButirList(Array.isArray(data) ? data : []);
      setKelompokList(Array.isArray(kelompok) ? kelompok : []);
    } catch {
      setButirList([]);
      setKelompokList([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBank();
  }, []);

  const { ada: kelompokTerbuka, toggle: bukaTutup } = useBukaTutup();
  const grup = useMemo(() => kelompokkan(butirList, kelompokList), [butirList, kelompokList]);
  const jumlahHalaman = Math.max(1, Math.ceil(grup.length / KISI_KISI_PER_HALAMAN));
  const halamanAktif = Math.min(halaman, jumlahHalaman);
  const nomorHalaman = susunNomorHalaman(halamanAktif, jumlahHalaman);
  const indeksAwal = (halamanAktif - 1) * KISI_KISI_PER_HALAMAN;
  const grupTerlihat = grup.slice(indeksAwal, indeksAwal + KISI_KISI_PER_HALAMAN);

  function bukaHalaman(berikut: number) {
    setHalaman(berikut);
    document.getElementById("bank-soal-tervalidasi")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function navigasiHalaman(className = "") {
    if (jumlahHalaman <= 1) return null;
    return (
      // [UI] BANK SOAL · NAVIGASI HALAMAN (PAGINATION)
      <nav aria-label={t.bankSoal.navigasiHalaman} className={`flex flex-wrap items-center justify-between gap-3 border-y border-[var(--line)] py-2.5 ${className}`}>
        <span className="text-xs text-[var(--ink-muted)] tabular-nums">
          {t.bankSoal.rentang(indeksAwal + 1, indeksAwal + grupTerlihat.length, grup.length)}
        </span>
        <div className="flex items-center justify-end gap-1">
          <Button type="button" size="sm" variant="secondary" className="!h-7 !w-7 !p-0 shrink-0" aria-label={t.bankSoal.sebelumnya} disabled={halamanAktif === 1} onClick={() => bukaHalaman(halamanAktif - 1)}>
            ‹
          </Button>
          <div role="group" aria-label={t.bankSoal.navigasiHalaman} className="flex items-center gap-0.5">
            {nomorHalaman.map((nomor, indeks) => typeof nomor === "number" ? (
              <button
                key={nomor}
                type="button"
                aria-label={t.bankSoal.halaman(nomor, jumlahHalaman)}
                aria-current={nomor === halamanAktif ? "page" : undefined}
                onClick={() => bukaHalaman(nomor)}
                className={`inline-flex h-7 min-w-6 items-center justify-center border px-1 font-mono text-xs tabular-nums transition-colors duration-[140ms] ${nomor === halamanAktif ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]" : "border-[var(--line-strong)] bg-[var(--canvas)] text-[var(--ink-muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)]"}`}
              >
                {nomor}
              </button>
            ) : (
              <span key={`${nomor}-${indeks}`} className="px-1 text-xs text-[var(--ink-muted)]" aria-hidden="true">…</span>
            ))}
          </div>
          <Button type="button" size="sm" variant="secondary" className="!h-7 !w-7 !p-0 shrink-0" aria-label={t.bankSoal.berikutnya} disabled={halamanAktif === jumlahHalaman} onClick={() => bukaHalaman(halamanAktif + 1)}>
            ›
          </Button>
        </div>
      </nav>
    );
  }

  // Langkah 1: cek penggunaan butir pada paket ujian aktif, lalu tentukan dialog.
  async function handleDelete(id: string) {
    setPesanHapus("");
    try {
      const hasil = await apiFetch(`/api/bank-soal/${id}/penggunaan`);
      setHapusTarget({
        id,
        paketAktif: hasil?.dipakai_aktif ? (hasil.paket_aktif ?? []) : null,
      });
    } catch (err: any) {
      setPesanHapus(err.message || t.bankSoal.cekPenggunaanGagal);
    }
  }

  // Langkah 2 (hanya jika tidak dipakai): guru mengonfirmasi, butir dihapus.
  async function konfirmasiHapus() {
    if (!hapusTarget || hapusTarget.paketAktif) return;
    setMenghapus(true);
    try {
      await apiFetch(`/api/bank-soal/${hapusTarget.id}`, { method: "DELETE" });
      setHapusTarget(null);
      await loadBank();
    } catch (err: any) {
      setHapusTarget(null);
      setPesanHapus(err.message || t.bankSoal.hapusGagal);
    } finally {
      setMenghapus(false);
    }
  }

  async function handleExport(format: FormatEkspor, denganKunci: boolean) {
    setPesanHapus("");
    setMengekspor(format);
    try {
      await unduhBerkas(
        `/api/bank-soal/export?format=${format}&kunci=${denganKunci}`,
        `bank_soal.${format}`
      );
      setDialogEkspor(false);
    } catch (err: any) {
      setDialogEkspor(false);
      setPesanHapus(err.message || t.bankSoal.eksporGagal);
    } finally {
      setMengekspor(null);
    }
  }

  return (
    <div>
      {/* [UI] BANK SOAL · HEADER HALAMAN + TOMBOL EKSPOR / RAKIT UJIAN */}
      {/* ↳ link (href) ke /rakit-ujian → file frontend/app/(guru)/rakit-ujian/page.tsx */}
      <PageHeader
        title={t.bankSoal.judul}
        description={t.bankSoal.deskripsi}
        action={
          butirList.length > 0 ? (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setDialogEkspor(true)}>
                {t.bankSoal.eksporTombol}
              </Button>
              <Link href="/rakit-ujian">
                <Button size="sm">{t.bankSoal.rakitUjian}</Button>
              </Link>
            </div>
          ) : undefined
        }
      />

      {pesanHapus && (
        <div className="p-3 mb-4 text-xs leading-relaxed text-[var(--status-ditolak)]">
          {pesanHapus}
        </div>
      )}

      {loading ? (
        <div className="border border-[var(--line)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--ink-muted)] font-mono">
          {t.bankSoal.memuat}
        </div>
      ) : butirList.length === 0 ? (
        // [UI] BANK SOAL · TAMPILAN KOSONG
        // ↳ link (href) ke /kisi-kisi → file frontend/app/(guru)/kisi-kisi/page.tsx
        <EmptyState
          title={t.bankSoal.kosongJudul}
          description={t.bankSoal.kosongDeskripsi}
          action={
            <Link href="/kisi-kisi">
              <Button size="sm">{t.bankSoal.buatKisiKisiBaru}</Button>
            </Link>
          }
        />
      ) : (
        <>
        <div id="bank-soal-tervalidasi" className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {grupTerlihat.map((g) => (
            <KelompokLipat
              key={g.kelompok.id}
              kelompok={g.kelompok}
              jumlah={g.butir.length}
              terbuka={kelompokTerbuka(g.kelompok.id)}
              onToggle={() => bukaTutup(g.kelompok.id)}
            >
              <div className="border border-[var(--line)] bg-[var(--canvas)] overflow-x-auto">
          {/* [UI] BANK SOAL · TABEL BUTIR TERVALIDASI */}
          {/* ↳ terdapat backend di file backend/app/routers/bank_soal.py → GET /api/bank-soal · cari komentar: INI ADALAH BACKEND DARI TABEL BANK SOAL */}
          {/* ↳ terdapat backend di file backend/app/routers/bank_soal.py → GET /api/bank-soal/kelompok · cari komentar: INI ADALAH BACKEND DARI TABEL BANK SOAL */}
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-[var(--surface)] border-b border-[var(--line)]">
              <tr>
                <th className="w-12 px-3 py-2.5 text-xs font-medium text-[var(--ink-muted)] font-mono">
                  #
                </th>
                <th className="px-3 py-2.5 text-xs font-medium text-[var(--ink-muted)]">
                  {t.bankSoal.kolom.pertanyaan}
                </th>
                <th className="w-20 px-3 py-2.5 text-xs font-medium text-[var(--ink-muted)]">
                  {t.bankSoal.kolom.bloom}
                </th>
                <th className="w-20 px-3 py-2.5 text-xs font-medium text-[var(--ink-muted)] text-right font-mono">
                  {t.bankSoal.kolom.bobot}
                </th>
                <th className="w-40 px-3 py-2.5 text-xs font-medium text-[var(--ink-muted)]">
                  {t.bankSoal.kolom.prediksiKesukaran}
                </th>
                <th className="w-28 px-3 py-2.5 text-xs font-medium text-[var(--ink-muted)]">
                  {t.bankSoal.kolom.status}
                </th>
                <th className="w-32 px-3 py-2.5 text-xs font-medium text-[var(--ink-muted)] text-right">
                  {t.bankSoal.kolom.aksi}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {g.butir.map((butir, idx) => {
                const kesukaranPct =
                  butir.prediksi_kesukaran !== null &&
                  butir.prediksi_kesukaran !== undefined
                    ? Math.round(butir.prediksi_kesukaran * 100)
                    : null;
                const isExpanded = expandedId === butir.id;

                return (
                  <React.Fragment key={butir.id}>
                    <tr
                      className={`transition-colors duration-140 ${
                        isExpanded ? "bg-[var(--surface)]/90" : "hover:bg-[var(--surface)]/60"
                      }`}
                    >
                      <td className="px-3 py-2.5 font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-2.5 max-w-md">
                        <p className="font-serif text-sm text-[var(--ink)] line-clamp-2 leading-relaxed">
                          <MathText text={butir.pertanyaan} />
                        </p>
                      </td>
                      <td className="px-3 py-2.5">
                        <BloomChip level={butir.level_bloom} target={butir.level_target} />
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-[var(--ink)]">
                        {butir.bobot_poin ?? 1}
                      </td>
                      <td className="px-3 py-2.5">
                        {kesukaranPct !== null ? (
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs tabular-nums text-[var(--ink)] w-9 text-right">
                              {kesukaranPct}%
                            </span>
                            <div className="h-1.5 w-16 bg-[var(--line)] rounded-none overflow-hidden">
                              <div
                                className="bg-[var(--accent)] h-full"
                                style={{ width: `${kesukaranPct}%` }}
                              />
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-[var(--ink-muted)] font-mono">
                            -
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge status={butir.status} />
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            onClick={() =>
                              setExpandedId(isExpanded ? null : butir.id)
                            }
                            className="text-xs text-[var(--accent-text)] hover:underline font-medium focus-visible:outline-none"
                          >
                            {isExpanded ? t.bankSoal.tutup : t.bankSoal.lihatSoal}
                          </button>
                          <button
                            onClick={() => setEditing(butir)}
                            className="text-xs text-[var(--accent-text)] hover:underline font-medium focus-visible:outline-none"
                          >
                            {t.bankSoal.edit}
                          </button>
                          <button
                            onClick={() => handleDelete(butir.id)}
                            className="text-xs text-[var(--ink-muted)] hover:text-[var(--status-ditolak)] transition-colors underline focus-visible:outline-none"
                          >
                            {t.bankSoal.hapus}
                          </button>
                        </div>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-[var(--surface)]">
                        <td colSpan={7} className="p-6 border-b border-[var(--line)]">
                          <div className="max-w-3xl space-y-4">
                            <div>
                              <span className="font-sans text-xs font-semibold text-[var(--ink-muted)] block mb-1">
                                {t.bankSoal.pertanyaanNaskah}
                              </span>
                              <p className="font-serif text-base text-[var(--ink)] leading-relaxed">
                                <MathText text={butir.pertanyaan} />
                              </p>
                            </div>

                            {butir.pilihan && (
                              <div className="space-y-1.5 pt-2">
                                <span className="font-sans text-xs font-semibold text-[var(--ink-muted)] block mb-1">
                                  {t.bankSoal.opsiJawaban}
                                </span>
                                {Object.entries(butir.pilihan).map(([key, val]) => {
                                  const isKey = key === butir.kunci_jawaban;
                                  return (
                                    <div
                                      key={key}
                                      className={`flex items-start gap-3 p-2.5 rounded text-sm transition-colors ${
                                        isKey
                                          ? "border border-transparent text-[var(--status-diterima)] font-medium"
                                          : "bg-[var(--canvas)] border border-[var(--line)] text-[var(--ink)]"
                                      }`}
                                    >
                                      <span className="font-mono text-xs font-semibold w-5 shrink-0 pt-0.5">
                                        {key}.
                                      </span>
                                      <span className="font-serif flex-1 leading-normal">
                                        <MathText text={val} />
                                      </span>
                                      {isKey && (
                                        <span
                                          className="inline-flex items-center text-[var(--status-diterima)] shrink-0 pt-0.5"
                                          title={t.umum.kunciJawaban}
                                        >
                                          <Lock size={14} strokeWidth={2} aria-label={t.umum.kunciJawaban} />
                                        </span>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {butir.pembahasan && (
                              <div className="bg-[var(--canvas)] border border-[var(--line)] p-4 text-xs mt-3">
                                <div className="font-sans text-xs font-medium text-[var(--ink-muted)] mb-1">
                                  {t.bankSoal.pembahasanNaskah}
                                </div>
                                <p className="font-serif text-[var(--ink)] leading-relaxed text-sm">
                                  <MathText text={butir.pembahasan} />
                                </p>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
            </KelompokLipat>
          ))}
        </div>
        {navigasiHalaman("mt-3")}
        </>
      )}

      {/* [UI] BANK SOAL · DIALOG PILIH FORMAT EKSPOR */}
      {/* ↳ terdapat backend di file backend/app/routers/bank_soal.py → GET /api/bank-soal/export · cari komentar: INI ADALAH BACKEND DARI EKSPOR BANK SOAL */}
      <EksporDialog
        open={dialogEkspor}
        formats={["pdf", "docx", "json"]}
        loading={mengekspor !== null}
        onExport={handleExport}
        onCancel={() => setDialogEkspor(false)}
      />

      {hapusTarget?.paketAktif ? (
        // [UI] BANK SOAL · DIALOG PERINGATAN BUTIR DIPAKAI UJIAN AKTIF UNTUK HAPUS
        // ↳ terdapat backend di file backend/app/routers/bank_soal.py → GET /api/bank-soal/{butir_id}/penggunaan · cari komentar: INI ADALAH BACKEND DARI CEK PENGGUNAAN BUTIR
        <ConfirmDialog
          open
          hideCancel
          title={t.bankSoal.tidakBisaHapusJudul}
          description={t.bankSoal.tidakBisaHapusDeskripsi}
          confirmLabel={t.bankSoal.mengerti}
          onConfirm={() => setHapusTarget(null)}
          onCancel={() => setHapusTarget(null)}
        >
          <ul className="space-y-1 border-y border-[var(--line)] py-2 text-sm text-[var(--ink)]">
            {hapusTarget.paketAktif.map((p) => (
              <li key={p.id} className="font-serif">{p.judul}</li>
            ))}
          </ul>
        </ConfirmDialog>
      ) : (
        // [UI] BANK SOAL · DIALOG KONFIRMASI HAPUS BUTIR
        // ↳ terdapat backend di file backend/app/routers/bank_soal.py → DELETE /api/bank-soal/{butir_id} · cari komentar: INI ADALAH BACKEND DARI HAPUS BUTIR BANK SOAL
        <ConfirmDialog
          open={hapusTarget !== null}
          variant="destructive"
          title={t.bankSoal.hapusJudul}
          description={t.bankSoal.konfirmasiHapus}
          confirmLabel={t.bankSoal.hapus}
          loading={menghapus}
          onConfirm={konfirmasiHapus}
          onCancel={() => setHapusTarget(null)}
        />
      )}

      {/* [UI] BANK SOAL · DIALOG EDIT BUTIR */}
      {/* ↳ terdapat backend di file backend/app/routers/butir.py → PATCH /api/butir/{butir_id} · cari komentar: INI ADALAH BACKEND DARI EDIT BUTIR */}
      <EditButirDialog
        butir={editing}
        onClose={() => setEditing(null)}
        onSaved={(baru) => {
          setButirList((prev) => prev.map((b) => (b.id === baru.id ? baru : b)));
          setEditing(null);
        }}
      />
    </div>
  );
}
