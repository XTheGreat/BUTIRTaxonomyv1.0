// Library kecil untuk membangun desain di Figma lewat relay ws://127.0.0.1:3055
// (plugin "Talk To Figma"). Semua command dijalankan berurutan di satu koneksi.
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

export const DEFAULT_CHANNEL = process.env.FIGMA_CHANNEL;
export const DEFAULT_URL = "ws://127.0.0.1:3055";

/** #RRGGBB atau #RRGGBBAA -> {r,g,b,a} 0..1 */
export function hex(h) {
  const s = h.replace("#", "");
  const r = parseInt(s.slice(0, 2), 16) / 255;
  const g = parseInt(s.slice(2, 4), 16) / 255;
  const b = parseInt(s.slice(4, 6), 16) / 255;
  const a = s.length >= 8 ? parseInt(s.slice(6, 8), 16) / 255 : 1;
  return { r, g, b, a };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class Figma {
  constructor({ url = DEFAULT_URL, channel = DEFAULT_CHANNEL, verbose = true } = {}) {
    this.url = url;
    if (!channel) throw new Error("Atur FIGMA_CHANNEL sesuai kanal plugin Figma.");
    this.channel = channel;
    this.verbose = verbose;
    this.pending = new Map();
    this.closed = false;
    this.ws = null;
    this.joinPromise = null;
    this.joinDone = false;
    this.count = 0;
    this.failures = [];
  }

  log(...a) { if (this.verbose) console.error("[figma]", ...a); }

  connect() {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.url);
      this.ws = ws;
      const timer = setTimeout(() => reject(new Error("timeout connect/join")), 15000);
      const fail = (e) => { clearTimeout(timer); reject(e); };
      this.joinPromise = { resolve: () => { clearTimeout(timer); resolve(); }, reject: fail };

      ws.addEventListener("open", () => {
        const id = randomUUID();
        this.joinId = id;
        ws.send(JSON.stringify({
          id, type: "join", channel: this.channel,
          message: { id, command: "join", params: { channel: this.channel, commandId: id } },
        }));
      });

      ws.addEventListener("message", (ev) => this._onMessage(ev));
      ws.addEventListener("error", (e) => {
        const msg = e?.error?.message || e?.message || "websocket error";
        if (!this.joinDone) this.joinPromise?.reject(new Error(msg));
        for (const p of this.pending.values()) p.reject(new Error(msg));
        this.pending.clear();
      });
      ws.addEventListener("close", (ev) => {
        this.closed = true;
        const msg = `relay close ${ev.code} ${ev.reason || ""}`.trim();
        if (!this.joinDone) this.joinPromise?.reject(new Error(msg));
        for (const p of this.pending.values()) p.reject(new Error(msg));
        this.pending.clear();
      });
    });
  }

  _onMessage(ev) {
    let json;
    try { json = JSON.parse(typeof ev.data === "string" ? ev.data : String(ev.data)); } catch { return; }

    if (json.type === "progress_update") {
      const d = json.message?.data || {};
      if (this.verbose && d.progress != null) this.log(`progress ${d.commandType || ""} ${d.progress}%`);
      return;
    }

    const inner = json.message && typeof json.message === "object" ? json.message : null;
    const env = inner && ("result" in inner || "error" in inner) ? inner : null;

    if (env && this.pending.has(env.id)) {
      const p = this.pending.get(env.id);
      this.pending.delete(env.id);
      if (env.error) p.reject(Object.assign(new Error(String(env.error)), { payload: env }));
      else p.resolve(env.result);
      return;
    }

    if (json.type === "system" && typeof json.message === "string") {
      if (/^Joined channel/i.test(json.message) && !this.joinDone) {
        this.joinDone = true;
        this.log(json.message);
        this.joinPromise?.resolve();
      }
      return;
    }

    if (!this.joinDone && env && env.id === this.joinId && !env.error) {
      this.joinDone = true;
      this.joinPromise?.resolve();
    }
  }

  async cmd(command, params = {}, { timeout = 25000 } = {}) {
    if (this.closed) throw new Error("websocket sudah tertutup");
    const id = randomUUID();
    const payload = JSON.stringify({
      id, type: "message", channel: this.channel,
      message: { id, command, params: { ...params, commandId: id } },
    });
    const promise = new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
    this.ws.send(payload);
    let timer;
    try {
      const result = await Promise.race([
        promise,
        new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(`timeout ${command}`)), timeout); }),
      ]);
      this.count++;
      return result;
    } catch (e) {
      this.count++;
      this.failures.push({ command, message: e.message });
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }

  async close() {
    try { this.ws?.close(); } catch { /* ignore */ }
  }

  // ---------- primitif ----------
  async frame({ x, y, w, h, name, fill, stroke, strokeWidth = 1, radius, parentId }) {
    const r = await this.cmd("create_frame", {
      x: Math.round(x), y: Math.round(y), width: Math.round(w), height: Math.round(h),
      name, parentId: parentId ?? this.currentParent,
      fillColor: fill ? hex(fill) : undefined,
      strokeColor: stroke ? hex(stroke) : undefined,
      strokeWeight: stroke ? strokeWidth : undefined,
    });
    if (radius != null) await this.cmd("set_corner_radius", { nodeId: r.id, radius });
    return r.id;
  }

  async rect({ x, y, w, h, name = "Rect", fill, stroke, strokeWidth = 1, radius, parentId }) {
    // strokeWeight dipakai di set_stroke_color
    const r = await this.cmd("create_rectangle", {
      x: Math.round(x), y: Math.round(y), width: Math.round(w), height: Math.round(h), name, parentId: parentId ?? this.currentParent,
    });
    const id = r.id;
    if (fill) await this.cmd("set_fill_color", { nodeId: id, color: hex(fill) });
    if (stroke) await this.cmd("set_stroke_color", { nodeId: id, color: hex(stroke), strokeWeight: strokeWidth });
    if (radius != null) await this.cmd("set_corner_radius", { nodeId: id, radius });
    return id;
  }

  async text({ x, y, text, size = 14, weight = 400, color = "#181C25", name, parentId }) {
    const r = await this.cmd("create_text", {
      x: Math.round(x), y: Math.round(y), text,
      fontSize: size, fontWeight: weight,
      fontColor: hex(color),
      name: name || text.slice(0, 40).replace(/\s+/g, " "),
      parentId: parentId ?? this.currentParent,
    });
    return r.id;
  }

  async line({ x, y, w, h = 1, color, parentId, name = "Garis" }) {
    return this.rect({ x, y, w, h, fill: color, parentId, name });
  }

  async move(nodeId, x, y) { return this.cmd("move_node", { nodeId, x, y }); }

  async exportPng(nodeId, file, scale = 1) {
    const r = await this.cmd("export_node_as_image", { nodeId, format: "PNG", scale }, { timeout: 120000 });
    const b64 = r?.imageData || r?.data || r?.image || r?.base64;
    if (!b64) throw new Error("export tanpa imageData: " + JSON.stringify(r).slice(0, 200));
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, Buffer.from(b64, "base64"));
    return file;
  }

  async deleteNode(nodeId) { return this.cmd("delete_node", { nodeId }); }
}

/** Gabungkan hasil desain ke spec agar bisa diverifikasi/dihitung. */
export async function runSteps(steps) {
  const out = [];
  for (const s of steps) out.push(await s);
  return out;
}

export { sleep };