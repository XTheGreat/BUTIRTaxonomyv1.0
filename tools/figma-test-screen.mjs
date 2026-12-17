import { Figma, DEFAULT_CHANNEL } from "./figma-lib.mjs";
import { T_LOW, W, H, frameAt } from "./figma-build-lib.mjs";
import { s02 } from "./figma-screens.mjs";

const f = new Figma({ channel: DEFAULT_CHANNEL });
await f.connect();

const id = await frameAt(f, T_LOW, 14000, 2000, W, H, "UJI — Kisi-kisi low", "UJI · Kisi-kisi (low-fi)", "Uji tata letak", async () => {
  await s02(f, T_LOW);
});
await f.exportPng(id, "tools/preview/test-kisi-low.png", 1);
console.log(JSON.stringify({ id, commands: f.count, failures: f.failures.slice(0, 5) }, null, 2));
await f.deleteNode(id);
await f.close();
process.exit(0);