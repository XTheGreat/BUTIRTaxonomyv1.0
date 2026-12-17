// Render desain BUTIR (Low-fi lalu Hi-fi) lewat relay Figma.
// Satu geometri untuk kedua gaya, dua palet: low (wireframe abu-abu) dan hi (token DESIGN.md).
// Pemakaian: node tools/figma-build.mjs low | hi | both
import { Figma, DEFAULT_CHANNEL } from "./figma-lib.mjs";

const W = 1440, H = 1024, MW = 390, MH = 844;
const GAP_X = 100, GAP_Y = 140;
const COLS = [0, 1540, 3080];
const ROWS = [0, 1164, 2328, 3492];
const MOBILE_X = 4620;
const MOBILE_ROWS = [0, 944, 1888, 2832];

const T_LOW = {
  mode: "low",
  frame: "#FFFFFF", frameStroke: "#BDBDBD",
  sidebar: "#F0F0F0", topbar: "#FFFFFF",
  panel: "#FFFFFF", panelStroke: "#BDBDBD",
  block: "#ECECEC", blockStroke: "#BDBDBD", alt: "#F7F7F7",
  ink: "#2B2B2B", muted: "#6E6E6E", faint: "#9A9A9A",
  primary: "#3B3B3B", primaryInk: "#FFFFFF",
  secondary: "#FFFFFF", secondaryStroke: "#8A8A8A",
  line: "#D5D5D5", accent: "#3B3B3B", accentSoft: "#E3E3E3",
  okBg: "#E9E9E9", okFg: "#3A3A3A",
  warnBg: "#E9E9E9", warnFg: "#3A3A3A",
  badBg: "#E9E9E9", badFg: "#3A3A3A",
  infoBg: "#E9E9E9", infoFg: "#3A3A3A",
  neutralBg: "#EFEFEF", neutralFg: "#3A3A3A",
};

const T_HI = {
  mode: "hi",
  frame: "#FFFFFF", frameStroke: "#E7E4DC",
  sidebar: "#FAF9F6", topbar: "#FFFFFF",
  panel: "#FFFFFF", panelStroke: "#E7E4DC",
  block: "#F6F4EE", blockStroke: "#E7E4DC", alt: "#FAF9F6",
  ink: "#181C25", muted: "#5A6070", faint: "#8C8778",
  primary: "#0F5F66", primaryInk: "#FFFFFF",
  secondary: "#FFFFFF", secondaryStroke: "#8C8778",
  line: "#E7E4DC", accent: "#0F5F66", accentSoft: "#E6F1F1",
  okBg: "#E8F3EB", okFg: "#1F6B3A",
  warnBg: "#FBF1D9", warnFg: "#8A5A00",
  badBg: "#FBEAEA", badFg: "#A4262C",
  infoBg: "#E6F1F1", infoFg: "#0F5F66",
  neutralBg: "#FAF9F6", neutralFg: "#5A6070",
};

const tw = (s, size, weight = 400) => Math.round(String(s).length * size * (weight >= 600 ? 0.56 : 0.52));

// ---------- primitif ----------
async function box(f, T, x, y, w, h, { fill = T.block, stroke = T.blockStroke, radius = 4, sw = 1, name = "Kotak" } = {}) {
  return f.rect({ x, y, w, h, fill, stroke: sw > 0 ? stroke : undefined, strokeWidth: sw, radius, name });
}
async function flat(f, T, x, y, w, h, { fill = T.block, radius, name = "Blok" } = {}) {
  return f.rect({ x, y, w, h, fill, radius, name });
}
async function label(f, T, x, y, s, { size = 13, weight = 400, color = T.ink, name } = {}) {
  return f.text({ x, y, text: s, size, weight, color, name });
}
const rightAt = (xRight, s, size, weight = 400) => xRight - tw(s, size, weight);
const centerAt = (x, w, s, size, weight = 400) => x + Math.round((w - tw(s, size, weight)) / 2);

async function chip(f, T, x, y, s, tone = "neutral", h = 24) {
  const colorMap = { ok: [T.okBg, T.okFg], warn: [T.warnBg, T.warnFg], bad: [T.badBg, T.badFg], info: [T.infoBg, T.infoFg], neutral: [T.neutralBg, T.neutralFg] };
  const [bg, fg] = colorMap[tone] || colorMap.neutral;
  const w = tw(s, 11, 600) + 20;
  await box(f, T, x, y, w, h, { fill: bg, stroke: bg, radius: 4, sw: 0, name: "Chip " + s });
  await label(f, T, x + 10, y + (h - 15) / 2, s, { size: 11, weight: 600, color: fg });
  return w;
}

async function button(f, T, x, y, w, h, s, variant = "secondary", { disabled = false } = {}) {
  const primary = variant === "primary";
  const bad = variant === "danger";
  const bg = disabled ? T.block : primary ? T.primary : bad ? T.badBg : T.secondary;
  const fg = disabled ? T.faint : primary ? T.primaryInk : bad ? T.badFg : T.ink;
  const stroke = disabled ? T.blockStroke : primary ? T.primary : bad ? T.badFg : T.secondaryStroke;
  await box(f, T, x, y, w, h, { fill: bg, stroke, radius: 4, name: "Tombol " + s });
  await label(f, T, centerAt(x, w, s, 13, 600), y + (h - 15) / 2, s, { size: 13, weight: 600, color: fg });
}

async function field(f, T, x, y, w, h, { label: lab, value = "", placeholder = "", mono = false, invalid = false, size = 14, hint } = {}) {
  if (lab) await label(f, T, x, y - 22, lab, { size: 12, weight: 600, color: T.ink });
  await box(f, T, x, y, w, h, {
    fill: T.mode === "low" ? T.alt : "#FFFFFF",
    stroke: invalid ? T.badFg : T.line, radius: 4, sw: invalid ? 1.5 : 1, name: "Input " + (lab || ""),
  });
  const s = value || placeholder;
  if (s) await label(f, T, x + 12, y + (h - size * 1.3) / 2, s, { size: mono ? Math.max(size, 16) : size, weight: mono ? 600 : 400, color: value ? T.ink : T.faint });
  if (hint) await label(f, T, x, y + h + 6, hint, { size: 11, color: invalid ? T.badFg : T.muted });
}

async function panel(f, T, x, y, w, h, { fill = T.panel, stroke = T.panelStroke, radius = 6 } = {}) {
  return box(f, T, x, y, w, h, { fill, stroke, radius, name: "Panel" });
}

async function divider(f, T, x, y, w) { return f.line({ x, y, w, color: T.line, parentId: undefined }); }

// ---------- shell ----------
const NAV = ["Dashboard", "Materi Ajar", "Kisi-kisi", "Butir Ditandai", "Butir Tertunda", "Rakit Ujian", "Daftar Ujian"];
const BADGE = { "Butir Ditandai": "3", "Butir Tertunda": "2" };

async function shellGuru(f, T, active, crumb) {
  await flat(f, T, 0, 0, W, H, { fill: T.frame, name: "Latar" });
  await flat(f, T, 0, 0, 248, H, { fill: T.sidebar, name: "Sidebar" });
  await f.line({ x: 248, y: 0, w: 1, h: H, color: T.line, name: "Garis sidebar" });

  await label(f, T, 24, 26, "BUTIR", { size: 20, weight: 700 });
  await label(f, T, 24, 54, "Sistem Butir Ujian", { size: 11, color: T.muted });

  let y = 100;
  for (const item of NAV) {
    const on = item === active;
    if (on) await box(f, T, 12, y - 6, 224, 36, { fill: T.accentSoft, stroke: T.accentSoft, sw: 0, radius: 4, name: "Nav aktif" });
    await label(f, T, 28, y + 4, item, { size: 13, weight: on ? 600 : 400, color: on ? T.ink : T.muted });
    if (BADGE[item]) {
      const b = BADGE[item];
      await box(f, T, 196, y + 1, 22, 18, { fill: T.primary, stroke: T.primary, sw: 0, radius: 4, name: "Badge" });
      await label(f, T, centerAt(196, 22, b, 10, 600), y + 4, b, { size: 10, weight: 600, color: T.primaryInk });
    }
    y += 44;
  }

  await flat(f, T, 248, 0, W - 248, 56, { fill: T.topbar, name: "Topbar" });
  await f.line({ x: 248, y: 56, w: W - 248, color: T.line, name: "Garis topbar" });
  await label(f, T, 272, 20, "BUTIR  /  " + crumb, { size: 12, color: T.muted });
  await label(f, T, rightAt(1360, "Rina Guru", 12, 500), 20, "Rina Guru", { size: 12, weight: 500, color: T.ink });
  await box(f, T, 1372, 14, 28, 28, { fill: T.accentSoft, stroke: T.accentSoft, sw: 0, radius: 6, name: "Avatar" });
  await label(f, T, centerAt(1372, 28, "RG", 10, 600), 21, "RG", { size: 10, weight: 600, color: T.accent });
}

async function pageHeader(f, T, title, desc, actions = []) {
  await label(f, T, 288, 100, title, { size: 28, weight: 700 });
  await label(f, T, 288, 140, desc, { size: 14, color: T.muted });
  let x = 1408;
  for (let i = actions.length - 1; i >= 0; i--) {
    const a = actions[i];
    const w = tw(a.label, 13, 600) + 36;
    x -= w;
    await button(f, T, x, 100, w, 40, a.label, a.variant, { disabled: a.disabled });
    x -= 12;
  }
}

// ---------- frame + caption ----------
async function frameAt(f, T, x, y, w, h, name, caption, note, body) {
  await label(f, T, x, y - 48, caption, { size: 13, weight: 600, color: T.mode === "low" ? "#3A3A3A" : T.ink });
  if (note) await label(f, T, x, y - 26, note, { size: 11, color: T.muted });
  // Frame dibuat di (0,0), isi digambar relatif ke frame, lalu frame dipindah ke posisi akhir.
  const id = await f.frame({ x: 0, y: 0, w, h, name, fill: T.frame, stroke: T.frameStroke, strokeWidth: 1 });
  f.currentParent = id;
  try {
    await body(id);
  } finally {
    f.currentParent = null;
  }
  await f.move(id, x, y);
  return id;
}

// ---------- tabel ----------
async function table(f, T, x, y, w, cols, rows, { rowH = 64, headH = 44 } = {}) {
  await box(f, T, x, y, w, headH, { fill: T.alt, stroke: T.line, radius: 0, name: "Header tabel" });
  for (const c of cols) await label(f, T, x + c.x + 16, y + 15, c.label, { size: 11, weight: 600, color: T.muted });
  let ry = y + headH;
  for (const r of rows) {
    await box(f, T, x, ry, w, rowH, { fill: T.panel, stroke: T.line, radius: 0, name: "Baris " + r[0] });
    for (const c of cols) {
      const val = r[c.key];
      if (!val) continue;
      if (typeof val === "object" && val.chip) {
        await chip(f, T, x + c.x + 16, ry + 20, val.chip, val.tone || "neutral");
      } else if (typeof val === "object" && val.action) {
        await label(f, T, x + c.x + 16, ry + 24, val.action, { size: 12, weight: 600, color: T.accent });
      } else {
        const isMono = c.mono === true;
        await label(f, T, x + c.x + 16, ry + (isMono ? 12 : 14), String(val), { size: isMono ? 15 : 13, weight: isMono ? 600 : 500, color: T.ink });
        if (r[c.key + "Sub"]) await label(f, T, x + c.x + 16, ry + 36, String(r[c.key + "Sub"]), { size: 11, color: T.muted });
      }
    }
    ry += rowH;
  }
  return ry;
}

export { Figma, DEFAULT_CHANNEL, W, H, MW, MH, COLS, ROWS, MOBILE_X, MOBILE_ROWS, GAP_X, GAP_Y, T_LOW, T_HI, tw, rightAt, centerAt, box, flat, label, chip, button, field, panel, divider, shellGuru, pageHeader, frameAt, table };