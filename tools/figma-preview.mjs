// Export frame dari state build ke PNG untuk verifikasi visual.
// node tools/figma-preview.mjs low 1,2,3 / node tools/figma-preview.mjs hi 5,10
import fs from "node:fs/promises";
import { Figma, DEFAULT_CHANNEL } from "./figma-lib.mjs";

const section = (process.argv[2] || "low").toLowerCase();
const nums = (process.argv[3] || "").split(",").filter(Boolean).map(Number);
const scale = Number(process.argv[4] || 1);
const state = JSON.parse(await fs.readFile("tools/figma-state.json", "utf8"));
const prefix = section === "hi" ? "H" : "L";
const list = nums.length ? nums : Object.keys(state[prefix] || {}).map(Number);
if (!state[prefix]) { console.error("belum ada state untuk " + prefix); process.exit(2); }

const f = new Figma({ channel: process.env.FIGMA_CHANNEL || DEFAULT_CHANNEL });
await f.connect();
const out = [];
for (const n of list) {
  const id = state[prefix][n];
  if (!id) { console.error("tidak ada frame " + prefix + "-" + n); continue; }
  const file = `tools/preview/${prefix.toLowerCase()}-${String(n).padStart(2, "0")}.png`;
  await f.exportPng(id, file, scale);
  out.push({ n, id, file });
}
console.log(JSON.stringify({ exported: out, commands: f.count, failures: f.failures.slice(0, 5) }, null, 2));
await f.close();
process.exit(0);