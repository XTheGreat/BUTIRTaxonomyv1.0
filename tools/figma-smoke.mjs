import { Figma, DEFAULT_CHANNEL } from "./figma-lib.mjs";

const f = new Figma({ channel: DEFAULT_CHANNEL });
await f.connect();

const frame = await f.frame({
  x: 14000, y: 1000, w: 480, h: 320,
  name: "SMOKE — uji koordinat", fill: "#FAF9F6", stroke: "#E7E4DC", radius: 6,
});
await f.rect({ parentId: frame, x: 24, y: 24, w: 200, h: 80, fill: "#EDEDED", stroke: "#B0B0B0", radius: 4, name: "kotak uji" });
await f.text({ parentId: frame, x: 24, y: 120, text: "Materi Ajar", size: 20, weight: 700, color: "#181C25" });
await f.text({ parentId: frame, x: 24, y: 152, text: "Dokumen rujukan kurikulum dan materi pembelajaran.", size: 14, weight: 400, color: "#5A6070" });
await f.rect({ parentId: frame, x: 24, y: 200, w: 120, h: 32, fill: "#0F5F66", radius: 4, name: "tombol" });
await f.text({ parentId: frame, x: 36, y: 208, text: "Unggah Materi", size: 13, weight: 600, color: "#FFFFFF" });
await f.line({ parentId: frame, x: 24, y: 260, w: 432, color: "#E7E4DC" });

const file = await f.exportPng(frame, "tools/preview/smoke.png", 1);
console.log(JSON.stringify({ frame, file, commands: f.count, failures: f.failures }, null, 2));

await f.deleteNode(frame);
await f.close();
process.exit(0);