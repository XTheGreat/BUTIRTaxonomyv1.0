// Bangun ulang beberapa frame tanpa membuat caption baru (caption lama tetap).
import fs from "node:fs/promises";
import { Figma, DEFAULT_CHANNEL } from "./figma-lib.mjs";
import { T_LOW, T_HI, W, H, MW, MH } from "./figma-build-lib.mjs";
import { s11, s15 } from "./figma-screens.mjs";

const state = JSON.parse(await fs.readFile("tools/figma-state.json", "utf8"));
const f = new Figma({ channel: process.env.FIGMA_CHANNEL || DEFAULT_CHANNEL });
await f.connect();

async function rebuild(T, x, y, w, h, name, body) {
  const id = await f.frame({ x: 0, y: 0, w, h, name, fill: T.frame, stroke: T.frameStroke, strokeWidth: 1 });
  f.currentParent = id;
  try { await body(f, T); } finally { f.currentParent = null; }
  await f.move(id, x, y);
  return id;
}

const baseLow = 200 + 140, baseHi = 5100 + 140;
const targets = [
  { sec: "L", n: 11, T: T_LOW, x: 1540, y: baseLow + 3492, w: W, h: H, name: "L-11 Hasil Ujian", body: s11 },
  { sec: "L", n: 15, T: T_LOW, x: 4620, y: baseLow + 2832, w: MW, h: MH, name: "L-15 Hasil Ujian", body: s15 },
  { sec: "H", n: 11, T: T_HI, x: 1540, y: baseHi + 3492, w: W, h: H, name: "H-11 Hasil Ujian", body: s11 },
  { sec: "H", n: 15, T: T_HI, x: 4620, y: baseHi + 2832, w: MW, h: MH, name: "H-15 Hasil Ujian", body: s15 },
];

for (const t of targets) {
  const old = state[t.sec]?.[t.n];
  if (old) await f.deleteNode(old);
  const id = await rebuild(t.T, t.x, t.y, t.w, t.h, t.name, t.body);
  state[t.sec][t.n] = id;
  console.log(`${t.name}: ${old} → ${id}`);
}
await fs.writeFile("tools/figma-state.json", JSON.stringify(state, null, 2));
console.log(JSON.stringify({ commands: f.count, failures: f.failures.slice(0, 5) }));
await f.close();
process.exit(0);