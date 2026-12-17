// Orkestrator build Figma: Low-fi dulu, lalu Hi-fi.
// node tools/figma-build.mjs low|hi|both
import fs from "node:fs/promises";
import { Figma, DEFAULT_CHANNEL } from "./figma-lib.mjs";
import {
  W, H, MW, MH, COLS, ROWS, MOBILE_X, MOBILE_ROWS, T_LOW, T_HI,
  label, flat, box, frameAt,
} from "./figma-build-lib.mjs";
import {
  s01, s02, s03, s04, s05, s06, s07, s08, s09, s10, s11, s12, s13, s14, s15,
} from "./figma-screens.mjs";

const DESKTOP = [
  [1, 0, 0], [2, 1, 0], [3, 2, 0],
  [4, 0, 1], [5, 1, 1], [6, 2, 1],
  [7, 0, 2], [8, 1, 2], [9, 2, 2],
  [10, 0, 3], [11, 1, 3],
];
const MOBILE = [[12, 0], [13, 1], [14, 2], [15, 3]];

const META = {
  1: { title: "Unggah Materi", role: "Guru", flow: "01 → 02" },
  2: { title: "Kisi-kisi & Sebaran Bloom", role: "Guru", flow: "02 → 04 · 02 → 03 (error)" },
  3: { title: "Error Sebaran Bloom 92%", role: "Guru", flow: "03 → 02 (perbaiki total)" },
  4: { title: "Debat Live", role: "Guru", flow: "04 → 05 (tinjau butir)" },
  5: { title: "Tinjau Butir", role: "Guru", flow: "05 → 06 (rakit ujian)" },
  6: { title: "Rakit Ujian", role: "Guru", flow: "06 → 07 (kode akses)" },
  7: { title: "Kode Akses", role: "Guru", flow: "07 → 08 (kode dibagikan)" },
  8: { title: "Masuk Ujian", role: "Siswa", flow: "08 → 09 (kode salah) · 08 → 10" },
  9: { title: "Kode Akses Salah", role: "Siswa", flow: "09 → 08 (coba lagi)" },
  10: { title: "Kerjakan Ujian", role: "Siswa", flow: "10 → 11 (hasil)" },
  11: { title: "Hasil Ujian", role: "Siswa", flow: "selesai" },
  12: { title: "Masuk Ujian", role: "Siswa (mobile)", flow: "12 → 13 (kode salah) · 12 → 14" },
  13: { title: "Kode Akses Salah", role: "Siswa (mobile)", flow: "13 → 12 (coba lagi)" },
  14: { title: "Kerjakan Ujian", role: "Siswa (mobile)", flow: "14 → 15 (hasil)" },
  15: { title: "Hasil Ujian", role: "Siswa (mobile)", flow: "selesai" },
};

const BODY = { 1: s01, 2: s02, 3: s03, 4: s04, 5: s05, 6: s06, 7: s07, 8: s08, 9: s09, 10: s10, 11: s11, 12: s12, 13: s13, 14: s14, 15: s15 };

const stateFile = "tools/figma-state.json";
async function loadState() {
  try { return JSON.parse(await fs.readFile(stateFile, "utf8")); } catch { return {}; }
}

async function notePanel(f, T) {
  await flat(f, T, 0, 0, 1120, 140, { fill: T.alt, name: "Catatan MCP" });
  await box(f, T, 0, 0, 1120, 140, { fill: T.alt, stroke: T.line, radius: 4, name: "Kotak catatan" });
  await label(f, T, 20, 18, "Catatan implementasi — batas MCP Figma", { size: 14, weight: 700 });
  await label(f, T, 20, 46, "• File \"BUTIR - IMK\" dan dua halaman tidak bisa dibuat lewat MCP (tidak ada command file/page). Dibuat dua bagian di halaman ini.", { size: 12, color: T.muted });
  await label(f, T, 20, 72, "• Prototipe klik tidak bisa diset (tidak ada command set_reactions). Alur hanya ditandai nomor frame dan catatan antar-frame.", { size: 12, color: T.muted });
  await label(f, T, 20, 98, "• Font terkunci Inter oleh plugin; Merriweather, Instrument Sans, dan JetBrains Mono tidak bisa dimuat.", { size: 12, color: T.muted });
}

async function buildSection(f, T, prefix, baseY, state, withNote) {
  if (withNote) await notePanel(f, T);
  const title = prefix === "L" ? "LOW-FI — Halaman 1 dari 2" : "HI-FI — Halaman 2 dari 2";
  const sub = prefix === "L"
    ? "Wireframe abu-abu: hanya kotak, garis, dan teks. Nomor frame mengikuti urutan layar."
    : "Mengikuti layar aplikasi dan token DESIGN.md. Radius, warna status, dan hierarki tipografi diterapkan.";
  await label(f, T, 0, baseY, title, { size: 28, weight: 700 });
  await label(f, T, 0, baseY + 40, sub, { size: 13, color: T.muted });

  const base = baseY + 140;
  state[prefix] = state[prefix] || {};

  const jobs = [];
  for (const [n, col, row] of DESKTOP) jobs.push({ n, x: COLS[col], y: base + ROWS[row], w: W, h: H });
  for (const [n, row] of MOBILE) jobs.push({ n, x: MOBILE_X, y: base + MOBILE_ROWS[row], w: MW, h: MH });

  for (const j of jobs) {
    const m = META[j.n];
    const nn = String(j.n).padStart(2, "0");
    const caption = `${prefix}-${nn} · ${m.role} — ${m.title}`;
    const flow = `${prefix === "L" ? "Alur" : "Alur"}: ${prefix}-${m.flow}`;
    const id = await frameAt(f, T, j.x, j.y, j.w, j.h, `${prefix}-${nn} ${m.title}`, caption, flow, async (frame) => {
      await BODY[j.n](f, T);
      // body menggambar di koordinat absolut frame; pindahkan ke dalam frame
      return frame;
    });
    state[prefix][j.n] = id;
    console.log(`${caption} → ${id}`);
  }
}

const mode = (process.argv[2] || "both").toLowerCase();
const f = new Figma({ channel: process.env.FIGMA_CHANNEL || DEFAULT_CHANNEL });
await f.connect();
const state = await loadState();
let code = 0;
try {
  if (mode !== "hi") await buildSection(f, T_LOW, "L", 200, state, true);
  if (mode !== "low") await buildSection(f, T_HI, "H", 5100, state, false);
  await fs.writeFile(stateFile, JSON.stringify(state, null, 2));
  console.log(JSON.stringify({ mode, commands: f.count, failures: f.failures.slice(0, 8), failureCount: f.failures.length }, null, 2));
  if (f.failures.length) code = 1;
} catch (e) {
  console.error("GAGAL:", e.message);
  code = 1;
} finally {
  await f.close();
  setTimeout(() => process.exit(code), 100);
}