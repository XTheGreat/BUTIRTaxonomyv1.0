#!/usr/bin/env node
// Client websocket langsung ke relay Figma lokal (ws://localhost:3055).
// Dipakai kalau MCP "figma" tidak tersedia: join channel, kirim command, tunggu hasil dari plugin
// "Talk To Figma" yang jalan di dalam Figma Desktop.
//
// Pemakaian:
//   node tools/figma-ws.mjs --channel contoh-kanal get_document_info
//   node tools/figma-ws.mjs --channel contoh-kanal get_node_info '{"nodeId":"1:2"}'
//   node tools/figma-ws.mjs --channel contoh-kanal --listen 30000
//   node tools/figma-ws.mjs --channel contoh-kanal --raw '{"command":"join","params":{"channel":"contoh-kanal"}}'
//
// Opsi: --url ws://127.0.0.1:3055  --timeout 30000  --pretty  --quiet
import { randomUUID } from "node:crypto";

const DEFAULT_URL = "ws://127.0.0.1:3055";
const relayUrl = new URL("http://127.0.0.1:3055");
const CLOSE_HINTS = new Map([
  [1006, "Koneksi diputus relay. Cek: relay hidup (port 3055) dan Origin tidak ditolak."],
]);

// ---------- argumen ----------
function parseArgs(argv) {
  const opts = {
    url: process.env.FIGMA_WS_URL || DEFAULT_URL,
    channel: null,
    timeout: 30000,
    pretty: true,
    quiet: false,
    listen: 0,
    raw: null,
    positional: [],
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--channel" || a === "-c") opts.channel = argv[++i];
    else if (a === "--url") opts.url = argv[++i];
    else if (a === "--timeout") opts.timeout = Number(argv[++i]);
    else if (a === "--listen") opts.listen = Number(argv[++i] ?? 15000);
    else if (a === "--raw") opts.raw = argv[++i];
    else if (a === "--pretty") opts.pretty = true;
    else if (a === "--compact") opts.pretty = false;
    else if (a === "--quiet" || a === "-q") opts.quiet = true;
    else if (a === "--help" || a === "-h") opts.help = true;
    else opts.positional.push(a);
  }
  return opts;
}

const HELP = `figma-ws — client relay Figma (ws://localhost:3055)

  node tools/figma-ws.mjs --channel <nama> <command> ['{"param":...}']
  node tools/figma-ws.mjs --channel <nama> --raw '{"command":...,"params":{...}}'
  node tools/figma-ws.mjs --channel <nama> --listen <ms>

Opsi: --url <ws-url>  --timeout <ms>  --compact  --quiet
`;

const opts = parseArgs(process.argv.slice(2));
if (opts.help || !opts.channel) {
  console.log(HELP);
  process.exit(opts.help ? 0 : 2);
}

let { command, params, raw } = (() => {
  if (opts.raw) {
    const parsed = JSON.parse(opts.raw);
    return { command: parsed.command, params: parsed.params ?? {}, raw: parsed };
  }
  const [cmd, ...rest] = opts.positional;
  if (!cmd) {
    if (opts.listen) return { command: null, params: {}, raw: null };   // mode listen tidak butuh command
    throw new Error("Command kosong. Contoh: get_document_info");
  }
  return { command: cmd, params: rest.length ? JSON.parse(rest.join(" ")) : {}, raw: null };
})();

// ---------- websocket minimal tanpa dependency (Node >= 22 punya global WebSocket) ----------
const WS = globalThis.WebSocket;
if (!WS) {
  console.error("Node ini tidak punya global WebSocket (butuh Node >= 22).");
  process.exit(2);
}

const log = (...a) => { if (!opts.quiet) console.error("[figma-ws]", ...a); };
const id = randomUUID();          // id command
const joinId = randomUUID();      // id khusus pesan join (ack-nya jangan sampai dianggap hasil command)
const send = (sock, obj) => sock.send(JSON.stringify(obj));

const sock = new WS(opts.url);
let phase = "connect";
let joinOk = false;
let settled = false;
let joinedAt = 0;
let timer = null;

const finish = (code, payload, errText) => {
  if (settled) return;
  settled = true;
  clearTimeout(timer);
  try { sock.close(); } catch {}
  if (errText) console.error("ERROR: " + errText);
  if (payload !== undefined) {
    console.log(opts.pretty ? JSON.stringify(payload, null, 2) : JSON.stringify(payload));
  }
  setTimeout(() => process.exit(code), 50);
};

const startClock = (ms, what) => {
  clearTimeout(timer);
  timer = setTimeout(() => finish(1, undefined, `${what} timeout ${ms} ms — plugin tidak menjawab.`), ms);
};

/** Ambil objek envelope dari relay/plugin dalam segala bentuk. */
function envelope(json) {
  if (!json || typeof json !== "object") return null;
  const inner = json.message;
  if (inner && typeof inner === "object" && ("result" in inner || "error" in inner || "id" in inner)) {
    return { id: inner.id, command: inner.command, result: inner.result, error: inner.error, raw: json };
  }
  return null;
}

sock.addEventListener("open", () => {
  log(`terhubung ke ${opts.url}`);
  phase = "join";
  startClock(Math.min(8000, opts.timeout), "join channel");
  send(sock, {
    id: joinId,
    type: "join",
    channel: opts.channel,
    message: { id: joinId, command: "join", params: { channel: opts.channel, commandId: joinId } },
  });
});

sock.addEventListener("message", (ev) => {
  let json;
  try { json = JSON.parse(typeof ev.data === "string" ? ev.data : ev.data.toString()); } catch { return; }

  if (json.type === "progress_update") {
    const d = json.message?.data ?? {};
    log(`progress ${d.commandType ?? "?"}: ${d.progress ?? "?"}% ${d.message ?? ""}`.trim());
    return;
  }

  const env = envelope(json);

  // Tahap join: relay membalas system "Joined channel: X" lalu system dengan {id, result}
  if (phase === "join") {
    if (json.type === "system" && typeof json.message === "string" && /Joined channel/i.test(json.message)) {
      joinOk = true;
      joinedAt = Date.now();
      log(json.message);
      phase = "wait-join-ack";
      clearTimeout(timer);
      timer = setTimeout(() => begin(), 300);
      return;
    }
    if (env && env.id === joinId) {
      if (env.error) return finish(1, env.raw?.message ?? env.raw, String(env.error));
      joinOk = true;
      log(`join ack: ${JSON.stringify(env.result)}`);
      begin();
      return;
    }
    if (json.type === "error") return finish(1, undefined, json.message || "join gagal");
    return;
  }

  if (env && env.id === id) {
    if (env.error) return finish(1, env.raw?.message ?? env.raw, String(env.error));
    return finish(0, env.result);
  }

  if (!opts.listen) log(`pesan lain di channel: ${JSON.stringify(json.message ?? json).slice(0, 200)}`);
  else console.log(JSON.stringify(json));
});

let started = false;
function begin() {
  if (settled || started) return;
  started = true;
  if (opts.listen) {
    log(`listen ${opts.listen} ms di channel ${opts.channel}`);
    phase = "listen";
    timer = setTimeout(() => finish(0, { listened: opts.listen, channel: opts.channel }), opts.listen);
    return;
  }
  phase = "command";
  startClock(opts.timeout, command);
  log(`kirim ${command} ${JSON.stringify(params)}`);
  send(sock, {
    id,
    type: "message",
    channel: opts.channel,
    message: { ...(raw ?? {}), id, command, params: { ...params, commandId: id } },
  });
}

sock.addEventListener("error", (ev) => {
  const msg = ev?.error?.message || ev?.message || "websocket error";
  finish(1, undefined, msg);
});

sock.addEventListener("close", (ev) => {
  if (settled) return;
  const hint = CLOSE_HINTS.get(ev.code) ?? "";
  finish(1, undefined, `relay menutup koneksi (code ${ev.code}) ${ev.reason || ""}${hint ? " — " + hint : ""}`);
});