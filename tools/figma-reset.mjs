// Hapus seluruh anak halaman (dokumen ini murni hasil build kita).
import { Figma, DEFAULT_CHANNEL } from "./figma-lib.mjs";

const f = new Figma({ channel: process.env.FIGMA_CHANNEL || DEFAULT_CHANNEL });
await f.connect();
const info = await f.cmd("get_node_info", { nodeId: "0:1" });
const kids = info?.children || [];
console.log("anak halaman:", kids.length);
let n = 0;
for (const k of kids) {
  try { await f.deleteNode(k.id); n++; } catch (e) { console.error("gagal hapus", k.id, e.message); }
}
console.log(JSON.stringify({ dihapus: n, dari: kids.length, commands: f.count, failures: f.failures.length }));
await f.close();
process.exit(0);