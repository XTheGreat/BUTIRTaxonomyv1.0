// Definisi layar. Setiap fungsi menggambar satu frame 1440x1024 (atau 390x844 mobile)
// memakai palet T (low/hi). Geometri identik untuk kedua gaya.
import {
  W, H, MW, MH, tw, rightAt, centerAt,
  box, flat, label, chip, button, field, panel, shellGuru, pageHeader,
} from "./figma-build-lib.mjs";

const SHADES_LOW = ["#3B3B3B", "#6E6E6E", "#9A9A9A", "#C4C4C4", "#E3E3E3"];
const SHADES_HI = ["#0F5F66", "#4E8A8F", "#8FB6B8", "#C9DCDD", "#E6F1F1"];
const shades = (T) => (T.mode === "low" ? SHADES_LOW : SHADES_HI);

// ---------- 01 · Unggah materi ----------
export async function s01(f, T) {
  await shellGuru(f, T, "Materi Ajar", "Materi Ajar");
  await pageHeader(f, T, "Materi Ajar", "Dokumen rujukan kurikulum dan materi pembelajaran sebagai sumber penyusunan butir soal.");

  await panel(f, T, 288, 200, 1120, 340);
  await label(f, T, 316, 224, "Unggah Materi Baru", { size: 20, weight: 700 });
  await label(f, T, 316, 256, "Tambahkan dokumen rujukan; teks akan dipecah dan siap dipakai menyusun butir.", { size: 12, color: T.muted });

  await field(f, T, 316, 318, 420, 42, { label: "Judul Materi", placeholder: "Contoh: Modul Aljabar Linear" });
  await label(f, T, 760, 296, "Berkas Materi", { size: 12, weight: 600 });
  await box(f, T, 760, 318, 420, 120, { fill: T.alt, stroke: T.line, radius: 6, name: "Dropzone berkas" });
  await label(f, T, centerAt(760, 420, "Tarik berkas ke sini atau pilih berkas", 13, 500), 356, "Tarik berkas ke sini atau pilih berkas", { size: 13, weight: 500 });
  await label(f, T, centerAt(760, 420, "PDF, DOCX, TXT · maks 20 MB", 11, 400), 384, "PDF, DOCX, TXT · maks 20 MB", { size: 11, color: T.muted });

  await button(f, T, 316, 456, 190, 40, "Unggah & Simpan Materi", "primary");
  await label(f, T, 522, 466, "Dokumen diproses menjadi potongan teks.", { size: 11, color: T.muted });

  await label(f, T, 288, 580, "Daftar Materi", { size: 20, weight: 700 });
  await label(f, T, 288, 610, "2 dokumen tersimpan", { size: 11, color: T.muted });

  const { table } = await import("./figma-build-lib.mjs");
  await table(f, T, 288, 640, 1120, [
    { key: "judul", label: "Judul", x: 0 },
    { key: "berkas", label: "Berkas", x: 560 },
    { key: "ukuran", label: "Ukuran", x: 700 },
    { key: "diunggah", label: "Diunggah", x: 820 },
    { key: "aksi", label: "Aksi", x: 1040 },
  ], [
    { judul: "Modul Aljabar Linear", judulSub: "Matematika · 24 potongan teks", berkas: "PDF", ukuran: "2,4 MB", diunggah: "28 Nov 2026", aksi: { action: "Hapus" } },
    { judul: "Kisi UAS Statistika", judulSub: "Statistika · 18 potongan teks", berkas: "DOCX", ukuran: "1,1 MB", diunggah: "26 Nov 2026", aksi: { action: "Hapus" } },
  ]);
}

// ---------- 02 · Kisi-kisi & sebaran Bloom ----------
async function bloomRows(f, T, x, y, rows, { invalid = false } = {}) {
  let ry = y;
  for (const r of rows) {
    await label(f, T, x, ry + 8, r.level, { size: 12, weight: 500 });
    await field(f, T, x + 240, ry, 64, 32, { value: String(r.n), invalid });
    await label(f, T, x + 310, ry + 8, "%", { size: 12, color: T.muted });
    const w = Math.round((r.n / 100) * 220);
    await flat(f, T, x + 340, ry + 11, 220, 10, { fill: T.mode === "low" ? "#E3E3E3" : "#EEF3F2", name: "Bar track" });
    if (w > 0) await flat(f, T, x + 340, ry + 11, w, 10, { fill: T.accent, name: "Bar " + r.level });
    await label(f, T, x + 572, ry + 6, `${r.n}%`, { size: 12, weight: 600, color: invalid ? T.badFg : T.ink });
    ry += 42;
  }
  return ry;
}

async function bloomLegend(f, T, x, y, rows, total, { invalid = false } = {}) {
  const sh = shades(T);
  let bx = x;
  const barW = 304;
  rows.forEach((r, i) => {
    const w = Math.round((r.n / total) * barW);
    flat(f, T, bx, y, w, 20, { fill: sh[i], name: "Segmen " + r.level });
    bx += w;
  });
  let ly = y + 34;
  rows.forEach((r, i) => {
    flat(f, T, x, ly + 2, 10, 10, { fill: sh[i], name: "Legenda" });
    label(f, T, x + 18, ly - 1, r.level, { size: 12 });
    label(f, T, rightAt(x + 304, `${r.n}%`, 12, 600), ly - 1, `${r.n}%`, { size: 12, weight: 600, color: invalid ? T.badFg : T.ink });
    ly += 34;
  });
  return ly;
}

const BLOOM_OK = [
  { level: "C1 · Mengingat", n: 20 },
  { level: "C2 · Memahami", n: 30 },
  { level: "C3 · Menerapkan", n: 25 },
  { level: "C4 · Menganalisis", n: 15 },
  { level: "C5 · Mengevaluasi", n: 10 },
];
const BLOOM_BAD = [
  { level: "C1 · Mengingat", n: 20 },
  { level: "C2 · Memahami", n: 30 },
  { level: "C3 · Menerapkan", n: 25 },
  { level: "C4 · Menganalisis", n: 10 },
  { level: "C5 · Mengevaluasi", n: 7 },
];

export async function s02(f, T) {
  await shellGuru(f, T, "Kisi-kisi", "Kisi-kisi");
  await pageHeader(f, T, "Rancang Kisi-kisi", "Spesifikasi teknis proporsi kognitif Taksonomi Bloom dan materi rujukan butir ujian.", [
    { label: "Catatan Debat", variant: "secondary" },
    { label: "Simpan Kisi-kisi", variant: "primary" },
  ]);

  await panel(f, T, 288, 200, 744, 600);
  await label(f, T, 316, 224, "Materi Rujukan", { size: 14, weight: 700 });
  await label(f, T, 316, 246, "Pilih dokumen yang menjadi basis ekstraksi butir.", { size: 11, color: T.muted });
  await box(f, T, 316, 270, 688, 150, { fill: T.panel, stroke: T.line, radius: 4, name: "Daftar materi" });
  for (let i = 0; i < 2; i++) {
    const ry = 270 + i * 56;
    await box(f, T, 332, ry + 20, 16, 16, { fill: i === 0 ? T.accent : T.panel, stroke: T.secondaryStroke, radius: 3, name: "Centang" });
    await label(f, T, 360, ry + 14, i === 0 ? "Modul Aljabar Linear" : "Kisi UAS Statistika", { size: 13, weight: 500 });
    await label(f, T, 360, ry + 34, i === 0 ? "Matematika · 24 potongan teks" : "Statistika · 18 potongan teks", { size: 11, color: T.muted });
    await label(f, T, rightAt(980, i === 0 ? "2,4 MB" : "1,1 MB", 11), ry + 22, i === 0 ? "2,4 MB" : "1,1 MB", { size: 11, color: T.muted });
  }
  await label(f, T, 316, 398, "1–2 dari 4 materi", { size: 11, color: T.muted });
  await label(f, T, 952, 396, "‹   ›", { size: 13, color: T.muted });

  await field(f, T, 316, 454, 160, 40, { label: "Jumlah Butir", value: "10" });
  await label(f, T, 492, 466, "Maksimum 50 butir", { size: 11, color: T.muted });

  await label(f, T, 316, 516, "Sebaran Bloom", { size: 12, weight: 600 });
  await label(f, T, rightAt(1004, "Total harus 100%", 11), 516, "Total harus 100%", { size: 11, color: T.muted });
  const end = await bloomRows(f, T, 316, 544, BLOOM_OK);
  await label(f, T, 316, end + 2, "Total", { size: 13, weight: 600 });
  await chip(f, T, 556, end - 4, "100%", "ok", 28);
  await label(f, T, 660, end + 6, "Proporsi tepat 100%", { size: 11, color: T.okFg });

  await panel(f, T, 1056, 200, 352, 600);
  await label(f, T, 1080, 224, "Ringkasan Sebaran", { size: 14, weight: 700 });
  await label(f, T, 1080, 246, "Proporsi kognitif soal", { size: 11, color: T.muted });
  const ly = await bloomLegend(f, T, 1080, 274, BLOOM_OK, 100);
  await label(f, T, 1080, ly + 6, "Total sebaran harus tepat 100%\nsebelum kisi-kisi dapat disimpan.", { size: 11, color: T.muted });

  await label(f, T, 288, 836, "Kisi-kisi Tersimpan", { size: 20, weight: 700 });
  await label(f, T, 288, 866, "1 kisi-kisi", { size: 11, color: T.muted });
  const { table } = await import("./figma-build-lib.mjs");
  await table(f, T, 288, 890, 1120, [
    { key: "judul", label: "Nama", x: 0 },
    { key: "materi", label: "Materi", x: 380 },
    { key: "jumlah", label: "Jumlah Butir", x: 660 },
    { key: "status", label: "Status", x: 830 },
    { key: "aksi", label: "Aksi", x: 1000 },
  ], [
    { judul: "Kisi UAS Statistika", judulSub: "Diperbarui 28 Nov 2026", materi: "Statistika Dasar", jumlah: "10 butir", status: { chip: "Draf", tone: "neutral" }, aksi: { action: "Buka" } },
  ], { rowH: 56 });
}

// ---------- 03 · Error sebaran Bloom (92%) ----------
export async function s03(f, T) {
  await shellGuru(f, T, "Kisi-kisi", "Kisi-kisi");
  await pageHeader(f, T, "Rancang Kisi-kisi", "Spesifikasi teknis proporsi kognitif Taksonomi Bloom dan materi rujukan butir ujian.", [
    { label: "Catatan Debat", variant: "secondary" },
    { label: "Simpan Kisi-kisi", variant: "primary", disabled: true },
  ]);

  await box(f, T, 288, 200, 1120, 64, { fill: T.badBg, stroke: T.badFg, radius: 6, name: "Galat sebaran" });
  await label(f, T, 312, 214, "!", { size: 16, weight: 700, color: T.badFg });
  await label(f, T, 336, 212, "Sebaran Bloom belum 100%", { size: 13, weight: 700, color: T.badFg });
  await label(f, T, 336, 234, "Total saat ini 92%. Sesuaikan porsi tiap level sebelum menyimpan.", { size: 12, color: T.badFg });

  await panel(f, T, 288, 280, 744, 560);
  await label(f, T, 316, 304, "Materi Rujukan", { size: 14, weight: 700 });
  await label(f, T, 316, 326, "Pilih dokumen yang menjadi basis ekstraksi butir.", { size: 11, color: T.muted });
  await box(f, T, 316, 350, 688, 44, { fill: T.panel, stroke: T.line, radius: 4, name: "Materi terpilih" });
  await box(f, T, 332, 364, 16, 16, { fill: T.accent, stroke: T.secondaryStroke, radius: 3, name: "Centang" });
  await label(f, T, 360, 358, "Modul Aljabar Linear", { size: 13, weight: 500 });
  await label(f, T, rightAt(980, "2,4 MB", 11), 366, "2,4 MB", { size: 11, color: T.muted });

  await field(f, T, 316, 430, 160, 40, { label: "Jumlah Butir", value: "10" });
  await label(f, T, 316, 492, "Sebaran Bloom", { size: 12, weight: 600 });
  await label(f, T, rightAt(1004, "Total harus 100%", 11), 492, "Total harus 100%", { size: 11, color: T.muted });
  const end = await bloomRows(f, T, 316, 520, BLOOM_BAD, { invalid: true });
  await label(f, T, 316, end + 2, "Total", { size: 13, weight: 600, color: T.badFg });
  await chip(f, T, 556, end - 4, "92%", "bad", 28);
  await label(f, T, 660, end + 6, "Kurang 8% dari 100%", { size: 11, color: T.badFg });
  await label(f, T, 316, 800, "Simpan dinonaktifkan sampai total tepat 100%.", { size: 11, color: T.badFg });

  await panel(f, T, 1056, 280, 352, 560);
  await label(f, T, 1080, 304, "Ringkasan Sebaran", { size: 14, weight: 700 });
  await label(f, T, 1080, 326, "Proporsi kognitif soal", { size: 11, color: T.muted });
  const ly = await bloomLegend(f, T, 1080, 354, BLOOM_BAD, 92, { invalid: true });
  await label(f, T, 1080, ly + 6, "Total 92% · belum memenuhi syarat", { size: 11, color: T.badFg });
  await chip(f, T, 1080, ly + 28, "Belum valid", "bad", 26);

  await label(f, T, 288, 864, "Perbaiki total menjadi 100% agar tombol Simpan Kisi-kisi aktif.", { size: 12, color: T.muted });
}// ---------- 04 · Debat live ----------
const AGENTS = [
  { name: "Penyusun", role: "Argumen konstruktif", status: "Selesai", tone: "neutral", body: "Kombinasi C(5,3) = 10. Distraktor 6 dan 20 menguji salah paham urutan.", time: "Giliran 1 · 14:31" },
  { name: "Kritikus", role: "Bantahan & celah", status: "Selesai", tone: "neutral", body: "Distraktor E (120) terlalu dekat dengan jawaban benar; rasional kunci belum menutup itu.", time: "Giliran 1 · 14:32" },
  { name: "Penjawab Buta", role: "Simulasi peserta", status: "Selesai", tone: "neutral", body: "Saya memilih 10 karena urutan tidak penting. Opsi 6 dan 20 tidak meyakinkan.", time: "Giliran 1 · 14:32" },
  { name: "Arbiter", role: "Putusan akhir", status: "Giliran", tone: "info", body: "Butir layak dengan revisi distraktor. Ronde 2 dilanjutkan untuk cek rasional.", time: "Giliran 2 · 14:33" },
];

export async function s04(f, T) {
  await shellGuru(f, T, "Kisi-kisi", "Debat Live");
  await pageHeader(f, T, "Debat Live", "Pantau keempat agen berdebat soal ini langsung saat prosesnya berjalan. Halaman diperbarui otomatis.", [
    { label: "Lihat Butir", variant: "secondary" },
    { label: "Tinjau Butir", variant: "primary" },
  ]);

  await panel(f, T, 288, 200, 1120, 120);
  await label(f, T, 312, 216, "Butir #BTR-042", { size: 14, weight: 700 });
  await label(f, T, 312, 240, "Sebuah perusahaan memiliki 5 kandidat dan 3 posisi lowongan. Berapa cara memilih?", { size: 13, color: T.ink });
  await chip(f, T, 312, 272, "Berdebat", "info");
  await chip(f, T, 412, 272, "Ronde 2 dari 5", "neutral");
  await chip(f, T, 560, 272, "C4 · Menganalisis", "neutral");
  await chip(f, T, 700, 272, "Bobot 2", "neutral");

  for (let i = 0; i < 4; i++) {
    const a = AGENTS[i];
    const x = 288 + (i % 2) * 572;
    const y = 340 + Math.floor(i / 2) * 166;
    await panel(f, T, x, y, 548, 150);
    await label(f, T, x + 20, y + 16, a.name, { size: 14, weight: 700 });
    await label(f, T, x + 20, y + 36, a.role, { size: 11, color: T.muted });
    await chip(f, T, x + 444, y + 12, a.status, a.tone);
    await label(f, T, x + 20, y + 62, a.body, { size: 12, color: T.ink });
    await label(f, T, x + 20, y + 122, a.time, { size: 10, color: T.muted });
  }

  await panel(f, T, 288, 672, 1120, 300);
  await label(f, T, 312, 696, "Linimasa Debat", { size: 14, weight: 700 });
  await label(f, T, rightAt(1384, "Diperbarui otomatis", 11), 696, "Diperbarui otomatis", { size: 11, color: T.muted });
  const events = [
    ["14:30", "Ronde 1 dimulai · 4 agen menerima konteks butir."],
    ["14:31", "Penyusun mengajukan butir dan kunci jawaban."],
    ["14:32", "Kritikus menandai distraktor E (120)."],
    ["14:33", "Arbiter meminta revisi; ronde 2 berjalan."],
  ];
  for (let i = 0; i < events.length; i++) {
    const [t, s] = events[i];
    const y = 732 + i * 38;
    flat(f, T, 312, y + 4, 6, 6, { fill: T.accent, radius: 3, name: "Titik linimasa" });
    await label(f, T, 330, y, t, { size: 11, weight: 600, color: T.muted });
    await label(f, T, 386, y, s, { size: 12 });
  }
  await label(f, T, 312, 900, "Transkrip lengkap tersimpan di Riwayat Debat.", { size: 11, color: T.muted });
}

// ---------- 05 · Tinjau butir ----------
export async function s05(f, T) {
  await shellGuru(f, T, "Butir Ditandai", "Butir Ditandai");
  await pageHeader(f, T, "Butir Ditandai", "Tinjau butir yang ditandai agen sebelum disimpan ke Bank Soal.", [
    { label: "Tolak Butir", variant: "danger" },
    { label: "Revisi & Terima", variant: "secondary" },
    { label: "Setujui & Simpan ke Bank", variant: "primary" },
  ]);
  await chip(f, T, 288, 196, "Ditandai", "warn");
  await label(f, T, 380, 202, "#BTR-042 · Kisi UAS Statistika · Ronde 2", { size: 12, color: T.muted });

  await panel(f, T, 288, 232, 744, 600);
  await label(f, T, 316, 264, "Sebuah perusahaan memiliki 5 kandidat dan 3 posisi lowongan.", { size: 20, weight: 600 });
  await label(f, T, 316, 294, "Berapa banyak cara memilih 3 dari 5 kandidat?", { size: 20, weight: 600 });
  await label(f, T, 316, 334, "Pilihan Ganda", { size: 11, color: T.muted });

  const opsi = [
    ["A", "6"],
    ["B", "10"],
    ["C", "20"],
    ["D", "60"],
    ["E", "120"],
  ];
  for (let i = 0; i < opsi.length; i++) {
    const [k, v] = opsi[i];
    const y = 358 + i * 52;
    const benar = k === "B";
    await box(f, T, 316, y, 688, 44, { fill: benar ? T.accentSoft : T.panel, stroke: benar ? T.accent : T.line, radius: 4, sw: benar ? 1.5 : 1, name: "Opsi " + k });
    await box(f, T, 332, y + 15, 14, 14, { fill: benar ? T.accent : T.panel, stroke: benar ? T.accent : T.secondaryStroke, radius: 3, name: "Radio " + k });
    await label(f, T, 360, y + 13, k + ".", { size: 13, weight: 600 });
    await label(f, T, 382, y + 13, v, { size: 13 });
    if (benar) await chip(f, T, 884, y + 10, "Kunci", "ok", 24);
  }

  await chip(f, T, 316, 626, "C4 · Menganalisis", "neutral");
  await chip(f, T, 466, 626, "Bobot 2", "neutral");
  await chip(f, T, 548, 626, "PG", "neutral");
  await f.line({ x: 316, y: 672, w: 688, color: T.line, name: "Garis" });
  await label(f, T, 316, 690, "Alasan Ditandai", { size: 12, weight: 700 });
  await label(f, T, 316, 712, "• Distraktor E (120) dinilai terlalu dekat dengan jawaban benar.", { size: 12 });
  await label(f, T, 316, 734, "• Rasional kunci belum menjelaskan mengapa urutan tidak dihitung.", { size: 12 });

  await panel(f, T, 1056, 232, 352, 600);
  await label(f, T, 1080, 256, "Riwayat Debat Naskah", { size: 14, weight: 700 });
  const riwayat = [
    ["Penyusun", "14:31", "Diterima", "ok"],
    ["Kritikus", "14:32", "Perlu revisi", "warn"],
    ["Arbiter", "14:33", "Diterima", "ok"],
  ];
  for (let i = 0; i < riwayat.length; i++) {
    const [n, t, v, tone] = riwayat[i];
    const y = 288 + i * 66;
    await label(f, T, 1080, y, n, { size: 13, weight: 600 });
    await label(f, T, 1080, y + 20, t + " · putusan ronde 2", { size: 11, color: T.muted });
    await chip(f, T, 1290, y + 2, v, tone, 24);
  }
  await f.line({ x: 1080, y: 500, w: 304, color: T.line, name: "Garis" });
  await label(f, T, 1080, 520, "Catatan Reviewer", { size: 12, weight: 700 });
  await box(f, T, 1080, 544, 304, 120, { fill: T.alt, stroke: T.line, radius: 4, name: "Catatan" });
  await label(f, T, 1096, 560, "Tulis alasan persetujuan atau\narahan revisi untuk butir ini.", { size: 12, color: T.faint });
  await label(f, T, 1080, 684, "Setujui untuk memindahkan butir ke Bank Soal.", { size: 11, color: T.muted });
}

// ---------- 06 · Rakit ujian ----------
export async function s06(f, T) {
  await shellGuru(f, T, "Rakit Ujian", "Rakit Ujian");
  await pageHeader(f, T, "Rakit Paket Ujian", "Pilih butir soal yang telah tervalidasi dan tetapkan konfigurasi durasi pelaksanaan ujian.");

  await panel(f, T, 288, 200, 1120, 140);
  await label(f, T, 312, 216, "Konfigurasi Naskah Ujian", { size: 14, weight: 700 });
  await field(f, T, 312, 262, 560, 40, { label: "Judul Ujian", value: "UAS Statistika Semester Ganjil" });
  await field(f, T, 896, 262, 160, 40, { label: "Durasi (menit)", value: "90" });

  await panel(f, T, 288, 364, 1120, 196);
  await label(f, T, 312, 380, "Rakit Otomatis", { size: 14, weight: 700 });
  await field(f, T, 312, 432, 140, 40, { label: "Jumlah Butir", value: "12" });
  await field(f, T, 476, 432, 260, 40, { label: "Cakupan Materi", value: "Semua materi" });
  await field(f, T, 760, 432, 120, 40, { label: "Target Bobot", value: "24" });
  await button(f, T, 900, 432, 188, 40, "Rakit Otomatis", "secondary");
  await label(f, T, 312, 488, "Sistem memilih butir tervalidasi sesuai sebaran Bloom pada kisi-kisi.", { size: 11, color: T.muted });

  await panel(f, T, 288, 584, 1120, 304);
  await label(f, T, 312, 600, "Pilih Butir Soal", { size: 14, weight: 700 });
  await label(f, T, 312, 628, "Bank Soal", { size: 13, weight: 700, color: T.ink });
  await flat(f, T, 312, 648, 74, 2, { fill: T.accent, name: "Garis tab" });
  await label(f, T, 410, 628, "Arsip", { size: 13, color: T.muted });
  await box(f, T, 900, 620, 484, 32, { fill: T.alt, stroke: T.line, radius: 4, name: "Cari butir" });
  await label(f, T, 916, 628, "Cari butir soal...", { size: 12, color: T.faint });

  await flat(f, T, 312, 664, 1072, 36, { fill: T.alt, name: "Header pilih butir" });
  await box(f, T, 328, 674, 16, 16, { fill: T.panel, stroke: T.secondaryStroke, radius: 3, name: "Centang semua" });
  await label(f, T, 356, 672, "Butir tersedia", { size: 11, weight: 600, color: T.muted });
  await label(f, T, rightAt(1368, "Terpilih 3 dari 12", 11, 500), 672, "Terpilih 3 dari 12", { size: 11, weight: 500, color: T.muted });

  const rows = [
    ["Kombinasi 5 kandidat, 3 posisi", "C3", "Diterima", "2"],
    ["Peluang kejadian saling lepas", "C2", "Diterima", "1"],
    ["Interpretasi histogram nilai", "C4", "Diterima", "2"],
  ];
  for (let i = 0; i < rows.length; i++) {
    const [q, c, st, b] = rows[i];
    const y = 704 + i * 52;
    await box(f, T, 312, y, 1072, 44, { fill: T.panel, stroke: T.line, radius: 0, name: "Butir " + (i + 1) });
    await box(f, T, 328, y + 14, 16, 16, { fill: i < 3 ? T.accent : T.panel, stroke: T.secondaryStroke, radius: 3, name: "Centang" });
    await label(f, T, 356, y + 13, q, { size: 13, weight: 500 });
    await chip(f, T, 980, y + 10, c, "neutral");
    await chip(f, T, 1060, y + 10, st, "ok");
    await label(f, T, 1200, y + 13, "Bobot " + b, { size: 12, color: T.muted });
  }

  await flat(f, T, 288, 908, 1120, 64, { fill: T.alt, name: "Footer rakit" });
  await label(f, T, 312, 928, "Terpilih 3 butir · 5 bobot", { size: 12, weight: 500 });
  await button(f, T, 1236, 920, 172, 40, "Terbitkan Ujian", "primary");
}

// ---------- 07 · Kode akses ----------
export async function s07(f, T) {
  await shellGuru(f, T, "Daftar Ujian", "Daftar Ujian");
  await pageHeader(f, T, "Daftar Paket Ujian", "Seluruh paket ujian yang telah disusun beserta status dan konfigurasi pelaksanaan.", [
    { label: "Rakit Ujian Baru", variant: "primary" },
  ]);

  const { table } = await import("./figma-build-lib.mjs");
  await table(f, T, 288, 200, 1120, [
    { key: "judul", label: "Judul", x: 0 },
    { key: "kode", label: "Kode Akses", x: 420, mono: true },
    { key: "status", label: "Status", x: 640 },
    { key: "durasi", label: "Durasi", x: 780 },
    { key: "butir", label: "Jumlah Butir", x: 900 },
    { key: "aksi", label: "Aksi", x: 1040 },
  ], [
    { judul: "UAS Statistika", judulSub: "Semester Ganjil", kode: "BTR-7K2M", status: { chip: "Aktif", tone: "ok" }, durasi: "90 menit", butir: "12 butir", aksi: { action: "Salin" } },
    { judul: "UTS Aljabar Linear", judulSub: "Kelas X", kode: "BTR-3N8Q", status: { chip: "Aktif", tone: "ok" }, durasi: "60 menit", butir: "10 butir", aksi: { action: "Salin" } },
    { judul: "Kuis Peluang", judulSub: "Remedial", kode: "BTR-9V1X", status: { chip: "Ditutup", tone: "neutral" }, durasi: "30 menit", butir: "5 butir", aksi: { action: "Salin" } },
  ], { rowH: 72 });

  await panel(f, T, 288, 500, 1120, 200);
  await label(f, T, 312, 524, "Kode Akses Naskah", { size: 14, weight: 700 });
  await label(f, T, 312, 546, "Peserta memasukkan kode ini pada halaman akses ujian.", { size: 12, color: T.muted });
  await label(f, T, 312, 582, "BTR-7K2M", { size: 44, weight: 700 });
  await button(f, T, 312, 648, 140, 40, "Salin Kode", "primary");
  await button(f, T, 468, 648, 150, 40, "Salin Tautan", "secondary");
  await label(f, T, rightAt(1384, "Aktif sampai ujian ditutup", 11), 660, "Aktif sampai ujian ditutup", { size: 11, color: T.muted });
  await label(f, T, 288, 724, "Kode dibuat otomatis saat ujian diterbitkan dan tidak dapat diubah.", { size: 11, color: T.muted });
}// ---------- 08 · Siswa: masuk (desktop) ----------
async function studentTop(f, T) {
  await label(f, T, 80, 48, "BUTIR", { size: 18, weight: 700 });
  await label(f, T, rightAt(1360, "Akses Peserta", 11), 54, "Akses Peserta", { size: 11, color: T.muted });
}

export async function s08(f, T) {
  await flat(f, T, 0, 0, W, H, { fill: T.frame, name: "Latar" });
  await studentTop(f, T);
  await panel(f, T, 380, 128, 680, 640);
  await label(f, T, 412, 164, "Lembar Pengerjaan Peserta", { size: 28, weight: 700 });
  await label(f, T, 412, 204, "Masukkan kode akses naskah dan nama lengkap untuk memulai pengerjaan.", { size: 13, color: T.muted });

  await field(f, T, 412, 282, 616, 48, { label: "Kode Akses Naskah", placeholder: "BTR-XXXX", mono: true });
  await field(f, T, 412, 382, 616, 48, { label: "Nama Lengkap Peserta", placeholder: "Masukkan nama lengkap Anda" });
  await button(f, T, 412, 460, 616, 48, "Mulai Pengerjaan Ujian", "primary");
  await label(f, T, 412, 528, "Pastikan koneksi internet stabil selama sesi ujian berlangsung.", { size: 11, color: T.muted });
  await f.line({ x: 412, y: 568, w: 616, color: T.line, name: "Garis" });
  await label(f, T, 412, 584, "Kode akses diberikan oleh pengawas. Hubungi pengawas jika kode tidak diterima.", { size: 11, color: T.muted });
  await label(f, T, 80, 944, "BUTIR — Sistem Butir Ujian", { size: 10, color: T.muted });
}

// ---------- 09 · Siswa: kode akses salah (desktop) ----------
export async function s09(f, T) {
  await flat(f, T, 0, 0, W, H, { fill: T.frame, name: "Latar" });
  await studentTop(f, T);
  await panel(f, T, 380, 128, 680, 700);
  await label(f, T, 412, 164, "Lembar Pengerjaan Peserta", { size: 28, weight: 700 });
  await label(f, T, 412, 204, "Masukkan kode akses naskah dan nama lengkap untuk memulai pengerjaan.", { size: 13, color: T.muted });

  await box(f, T, 412, 244, 616, 72, { fill: T.badBg, stroke: T.badFg, radius: 6, name: "Galat kode akses" });
  await label(f, T, 430, 258, "Kode akses tidak valid", { size: 13, weight: 700, color: T.badFg });
  await label(f, T, 430, 280, "Periksa kembali kode dari pengawas, lalu coba lagi.", { size: 12, color: T.badFg });

  await field(f, T, 412, 358, 616, 48, { label: "Kode Akses Naskah", value: "BTR-8K1X", mono: true, invalid: true });
  await field(f, T, 412, 458, 616, 48, { label: "Nama Lengkap Peserta", value: "Ayu Lestari" });
  await button(f, T, 412, 536, 616, 48, "Mulai Pengerjaan Ujian", "primary");
  await label(f, T, 412, 604, "Pastikan koneksi internet stabil selama sesi ujian berlangsung.", { size: 11, color: T.muted });
  await f.line({ x: 412, y: 644, w: 616, color: T.line, name: "Garis" });
  await label(f, T, 412, 660, "Kode akses diberikan oleh pengawas. Hubungi pengawas jika kode tidak diterima.", { size: 11, color: T.muted });
  await label(f, T, 80, 944, "BUTIR — Sistem Butir Ujian", { size: 10, color: T.muted });
}

// ---------- 10 · Siswa: kerjakan ujian (desktop) ----------
export async function s10(f, T) {
  await flat(f, T, 0, 0, W, H, { fill: T.frame, name: "Latar" });
  await flat(f, T, 0, 0, W, 64, { fill: T.topbar, name: "Topbar" });
  await f.line({ x: 0, y: 64, w: W, color: T.line, name: "Garis topbar" });
  await label(f, T, 40, 20, "BUTIR", { size: 18, weight: 700 });
  await label(f, T, 520, 22, "Sisa waktu: 00:42:18", { size: 14, weight: 600, color: T.ink });
  await button(f, T, 1260, 12, 124, 40, "Kumpulkan", "primary");

  await label(f, T, 140, 104, "Butir 3 dari 10", { size: 14, weight: 700 });
  await chip(f, T, 300, 100, "3/10 Terjawab", "info");
  await flat(f, T, 140, 140, 680, 6, { fill: T.mode === "low" ? "#DDDDDD" : "#EEF3F2", name: "Track progres" });
  await flat(f, T, 140, 140, 204, 6, { fill: T.accent, name: "Progres" });

  await label(f, T, 140, 172, "Sebuah perusahaan memiliki 5 kandidat dan 3 posisi lowongan.\nBerapa banyak cara memilih 3 dari 5 kandidat?", { size: 20, weight: 600 });
  await label(f, T, 140, 252, "Pilihan Ganda", { size: 11, color: T.muted });

  const opsi = [["A", "6"], ["B", "10"], ["C", "20"], ["D", "60"]];
  for (let i = 0; i < opsi.length; i++) {
    const [k, v] = opsi[i];
    const y = 276 + i * 64;
    const pilih = k === "B";
    await box(f, T, 140, y, 680, 52, { fill: pilih ? T.accentSoft : T.panel, stroke: pilih ? T.accent : T.line, radius: 4, sw: pilih ? 1.5 : 1, name: "Opsi " + k });
    await box(f, T, 156, y + 18, 16, 16, { fill: pilih ? T.accent : T.panel, stroke: pilih ? T.accent : T.secondaryStroke, radius: 3, name: "Radio " + k });
    await label(f, T, 184, y + 16, k + ".", { size: 13, weight: 600 });
    await label(f, T, 208, y + 15, v, { size: 14 });
  }

  await button(f, T, 140, 640, 170, 44, "← Sebelumnya", "secondary");
  await button(f, T, 650, 640, 170, 44, "Selanjutnya →", "primary");

  await panel(f, T, 1000, 104, 300, 620);
  await label(f, T, 1024, 124, "Daftar Butir Soal", { size: 14, weight: 700 });
  await label(f, T, 1024, 148, "3/10 Terjawab", { size: 11, color: T.muted });
  for (let n = 1; n <= 10; n++) {
    const c = (n - 1) % 5;
    const r = Math.floor((n - 1) / 5);
    const x = 1024 + c * 54;
    const y = 180 + r * 54;
    const jawab = n <= 3;
    const now = n === 3;
    await box(f, T, x, y, 44, 44, { fill: jawab ? T.accent : T.panel, stroke: now ? T.accent : T.line, radius: 4, sw: now ? 2 : 1, name: "Nomor " + n });
    await label(f, T, centerAt(x, 44, String(n), 13, 600), y + 14, String(n), { size: 13, weight: 600, color: jawab ? T.primaryInk : T.ink });
  }
  flat(f, T, 1024, 340, 12, 12, { fill: T.accent, radius: 3, name: "Legenda" });
  await label(f, T, 1044, 338, "Terjawab", { size: 11, color: T.muted });
  await box(f, T, 1024, 366, 12, 12, { fill: T.panel, stroke: T.accent, radius: 3, sw: 2, name: "Legenda" });
  await label(f, T, 1044, 364, "Sedang dikerjakan", { size: 11, color: T.muted });
  await label(f, T, 140, 720, "Jawaban tersimpan otomatis di perangkat ini.", { size: 11, color: T.muted });
}

// ---------- 11 · Siswa: hasil (desktop) ----------
export async function s11(f, T) {
  await flat(f, T, 0, 0, W, H, { fill: T.frame, name: "Latar" });
  await studentTop(f, T);
  await panel(f, T, 360, 96, 720, 800);
  await label(f, T, 392, 128, "Lembar Hasil Penilaian Peserta", { size: 24, weight: 700 });
  await label(f, T, 392, 166, "Ayu Lestari · BTR-7K2M · UAS Statistika", { size: 12, color: T.muted });
  await f.line({ x: 392, y: 196, w: 656, color: T.line, name: "Garis" });
  await label(f, T, 392, 216, "Skor Perolehan", { size: 11, color: T.muted });
  await label(f, T, 392, 232, "80", { size: 64, weight: 700 });
  await label(f, T, 508, 274, "/ 100", { size: 16, color: T.muted });
  await chip(f, T, 392, 318, "Selesai", "ok");
  await label(f, T, 392, 358, "Ringkasan: 8 benar dari total 10 butir soal", { size: 13 });
  await f.line({ x: 392, y: 398, w: 656, color: T.line, name: "Garis" });
  await label(f, T, 392, 418, "Rincian Jawaban", { size: 14, weight: 700 });
  await label(f, T, 392, 446, "No", { size: 11, weight: 600, color: T.muted });
  await label(f, T, 452, 446, "Jawaban", { size: 11, weight: 600, color: T.muted });
  await label(f, T, 556, 446, "Status", { size: 11, weight: 600, color: T.muted });

  const rows = [["1", "B", "Benar", "ok"], ["2", "A", "Salah", "bad"], ["3", "C", "Benar", "ok"], ["4", "D", "Benar", "ok"]];
  for (let i = 0; i < rows.length; i++) {
    const [no, jw, st, tone] = rows[i];
    const y = 470 + i * 44;
    await label(f, T, 392, y + 8, no, { size: 13, weight: 600 });
    await label(f, T, 452, y + 8, jw, { size: 13 });
    await chip(f, T, 556, y + 4, st, tone);
    if (i < rows.length - 1) await f.line({ x: 392, y: y + 40, w: 656, color: T.line, name: "Garis" });
  }
  await label(f, T, 392, 650, "Lihat semua 10 butir", { size: 12, weight: 600, color: T.accent });
  await label(f, T, 392, 690, "Naskah ujian telah tersimpan dan terarsip ke dalam basis data akademik.", { size: 11, color: T.muted });
  await label(f, T, 80, 944, "BUTIR — Sistem Butir Ujian", { size: 10, color: T.muted });
}

// ---------- 12 · Siswa mobile: masuk ----------
async function mobileBrand(f, T) {
  await label(f, T, 24, 24, "BUTIR", { size: 16, weight: 700 });
  await label(f, T, 24, 812, "BUTIR — Sistem Butir Ujian", { size: 10, color: T.muted });
}

export async function s12(f, T) {
  await flat(f, T, 0, 0, MW, MH, { fill: T.frame, name: "Latar" });
  await mobileBrand(f, T);
  await panel(f, T, 20, 80, 350, 520);
  await label(f, T, 44, 108, "Lembar Pengerjaan", { size: 18, weight: 700 });
  await label(f, T, 44, 130, "Peserta", { size: 18, weight: 700 });
  await label(f, T, 44, 162, "Masukkan kode akses naskah dan nama lengkap\nuntuk memulai.", { size: 12, color: T.muted });
  await field(f, T, 44, 244, 302, 44, { label: "Kode Akses Naskah", placeholder: "BTR-XXXX", mono: true, size: 13 });
  await field(f, T, 44, 334, 302, 44, { label: "Nama Lengkap Peserta", placeholder: "Nama lengkap Anda", size: 13 });
  await button(f, T, 44, 398, 302, 44, "Mulai Pengerjaan Ujian", "primary");
  await label(f, T, 44, 458, "Pastikan koneksi internet stabil selama sesi ujian berlangsung.", { size: 10, color: T.muted });
  await label(f, T, 44, 520, "Kode akses diberikan oleh pengawas.", { size: 10, color: T.muted });
}

// ---------- 13 · Siswa mobile: kode salah ----------
export async function s13(f, T) {
  await flat(f, T, 0, 0, MW, MH, { fill: T.frame, name: "Latar" });
  await mobileBrand(f, T);
  await panel(f, T, 20, 80, 350, 560);
  await label(f, T, 44, 104, "Lembar Pengerjaan", { size: 18, weight: 700 });
  await label(f, T, 44, 126, "Peserta", { size: 18, weight: 700 });
  await box(f, T, 44, 160, 302, 80, { fill: T.badBg, stroke: T.badFg, radius: 6, name: "Galat kode akses" });
  await label(f, T, 60, 172, "Kode akses tidak valid", { size: 12, weight: 700, color: T.badFg });
  await label(f, T, 60, 192, "atau ujian belum aktif. Periksa kembali", { size: 11, color: T.badFg });
  await label(f, T, 60, 208, "kode dari pengawas, lalu coba lagi.", { size: 11, color: T.badFg });
  await field(f, T, 44, 286, 302, 44, { label: "Kode Akses Naskah", value: "BTR-8K1X", mono: true, invalid: true, size: 13 });
  await field(f, T, 44, 376, 302, 44, { label: "Nama Lengkap Peserta", value: "Ayu Lestari", size: 13 });
  await button(f, T, 44, 440, 302, 44, "Mulai Pengerjaan Ujian", "primary");
  await label(f, T, 44, 500, "Pastikan koneksi internet stabil selama sesi ujian berlangsung.", { size: 10, color: T.muted });
  await label(f, T, 44, 560, "Kode akses diberikan oleh pengawas.", { size: 10, color: T.muted });
}

// ---------- 14 · Siswa mobile: kerjakan ----------
export async function s14(f, T) {
  await flat(f, T, 0, 0, MW, MH, { fill: T.frame, name: "Latar" });
  await flat(f, T, 0, 0, MW, 56, { fill: T.topbar, name: "Topbar" });
  await f.line({ x: 0, y: 56, w: MW, color: T.line, name: "Garis topbar" });
  await label(f, T, 24, 18, "BUTIR", { size: 16, weight: 700 });
  await button(f, T, 254, 10, 112, 36, "Kumpulkan", "primary");

  await label(f, T, 24, 84, "Butir 3 dari 10", { size: 13, weight: 700 });
  await label(f, T, rightAt(366, "00:42:18", 13, 700), 84, "00:42:18", { size: 13, weight: 700 });
  await flat(f, T, 24, 106, 342, 4, { fill: T.mode === "low" ? "#DDDDDD" : "#EEF3F2", name: "Track" });
  await flat(f, T, 24, 106, 103, 4, { fill: T.accent, name: "Progres" });
  await label(f, T, 24, 118, "3/10 Terjawab", { size: 10, color: T.muted });

  await label(f, T, 24, 144, "Sebuah perusahaan memiliki 5\nkandidat dan 3 posisi lowongan.\nBerapa cara memilih 3 dari 5\nkandidat?", { size: 18, weight: 600 });
  await label(f, T, 24, 244, "Pilihan Ganda", { size: 10, color: T.muted });
  const opsi = [["A", "6"], ["B", "10"], ["C", "20"], ["D", "60"]];
  for (let i = 0; i < opsi.length; i++) {
    const [k, v] = opsi[i];
    const y = 264 + i * 56;
    const pilih = k === "B";
    await box(f, T, 24, y, 342, 50, { fill: pilih ? T.accentSoft : T.panel, stroke: pilih ? T.accent : T.line, radius: 4, sw: pilih ? 1.5 : 1, name: "Opsi " + k });
    await box(f, T, 40, y + 17, 16, 16, { fill: pilih ? T.accent : T.panel, stroke: pilih ? T.accent : T.secondaryStroke, radius: 3, name: "Radio " + k });
    await label(f, T, 68, y + 15, k + ".", { size: 13, weight: 600 });
    await label(f, T, 92, y + 14, v, { size: 13 });
  }

  await box(f, T, 24, 560, 342, 44, { fill: T.alt, stroke: T.line, radius: 4, name: "Daftar butir" });
  await label(f, T, 40, 574, "Daftar Butir Soal", { size: 12, weight: 600 });
  await label(f, T, rightAt(350, "3/10", 11, 500), 574, "3/10", { size: 11, weight: 500, color: T.muted });

  await button(f, T, 24, 680, 150, 44, "← Sebelumnya", "secondary");
  await button(f, T, 216, 680, 150, 44, "Selanjutnya →", "primary");
  await label(f, T, 24, 744, "Jawaban tersimpan otomatis.", { size: 10, color: T.muted });
}

// ---------- 15 · Siswa mobile: hasil ----------
export async function s15(f, T) {
  await flat(f, T, 0, 0, MW, MH, { fill: T.frame, name: "Latar" });
  await mobileBrand(f, T);
  await panel(f, T, 20, 80, 350, 680);
  await label(f, T, 44, 104, "Lembar Hasil", { size: 18, weight: 700 });
  await label(f, T, 44, 126, "Penilaian Peserta", { size: 18, weight: 700 });
  await label(f, T, 44, 158, "Ayu Lestari · BTR-7K2M", { size: 11, color: T.muted });
  await f.line({ x: 44, y: 182, w: 302, color: T.line, name: "Garis" });
  await label(f, T, 44, 198, "Skor Perolehan", { size: 10, color: T.muted });
  await label(f, T, 44, 216, "80", { size: 56, weight: 700 });
  await label(f, T, 128, 248, "/ 100", { size: 13, color: T.muted });
  await chip(f, T, 44, 286, "Selesai", "ok");
  await label(f, T, 44, 322, "Ringkasan: 8 benar dari total 10 butir soal", { size: 11 });
  await f.line({ x: 44, y: 364, w: 302, color: T.line, name: "Garis" });
  await label(f, T, 44, 380, "Rincian Jawaban", { size: 12, weight: 700 });
  const rows = [["1", "B", "Benar", "ok"], ["2", "A", "Salah", "bad"], ["3", "C", "Benar", "ok"]];
  for (let i = 0; i < rows.length; i++) {
    const [no, jw, st, tone] = rows[i];
    const y = 404 + i * 40;
    await label(f, T, 44, y + 6, no, { size: 12, weight: 600 });
    await label(f, T, 86, y + 6, jw, { size: 12 });
    await chip(f, T, 150, y + 2, st, tone, 22);
  }
  await label(f, T, 44, 572, "Lihat semua 10 butir", { size: 11, weight: 600, color: T.accent });
  await label(f, T, 44, 600, "Naskah ujian telah tersimpan dan terarsip\nke dalam basis data akademik.", { size: 10, color: T.muted });
}