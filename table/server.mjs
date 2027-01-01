// King table: this Mac keeps the one shared game, every screen on the home Wi-Fi shows it. No accounts, no internet: node table/server.mjs
import http from "node:http"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const need = createRequire(import.meta.url), { apply, fresh, No, K } = need("./rules.js"), qr = need("./qr.js");
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.dirname(HERE), PORT = +process.env.PORT || 5464, FILE = process.env.KING_DATA || path.join(HERE, "data.json"), IDLE = 45 * 60e3;
const TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8", svg: "image/svg+xml", woff2: "font/woff2", png: "image/png", webmanifest: "application/manifest+json" };
const FILES = { "/": "table/index.html", "/board": "table/index.html", ...Object.fromEntries(["engine.js", "words.js", "art.js", "app.js", "style.css", "studio.svg", "fonts/yeseva-latin.woff2", "fonts/yeseva-latin-ext.woff2"].map((f) => ["/" + f, f])), ...Object.fromEntries(["table.js", "table.css", "icon-180.png", "icon-512.png", "app.webmanifest"].map((f) => ["/" + f, "table/" + f])) };
let S = fresh(), text = ""; try { text = fs.readFileSync(FILE, "utf8"); } catch (e) { if (e.code !== "ENOENT") throw e; }
if (text) { let x = null; try { x = JSON.parse(text); } catch (e) { } const c = K.clean(x); S = { v: (x && +x.v) || 0, games: c.games, active: c.active }; if (c.bad) fs.copyFileSync(FILE, FILE + ".broken-" + Date.now()); }   // what can't be read is set aside, never thrown away
const save = () => { fs.writeFileSync(FILE + ".new", JSON.stringify(S), { mode: 0o600 }); fs.renameSync(FILE + ".new", FILE); };
const inside = (ip) => /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)/.test(ip);   // only the home network
const lan = () => Object.entries(os.networkInterfaces()).filter(([n]) => (process.platform === "darwin" ? /^en/.test(n) : !/vEthernet|VirtualBox|VMware|docker|^br-|^veth|tun|tap|Tailscale/i.test(n))).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true })).flatMap(([, a]) => a).filter((a) => a.family === "IPv4" && !a.internal && inside(a.address) && !a.address.startsWith("169.")).map((a) => a.address);
let name = ""; try { name = execFileSync("scutil", ["--get", "LocalHostName"], { encoding: "utf8" }).trim(); } catch (e) { }
const local = name ? `${name.toLowerCase()}.local` : "", hosts = () => new Set(["localhost", "127.0.0.1", local, ...lan()].filter(Boolean).map((h) => `${h}:${PORT}`));
const screens = new Set(); let quiet = Date.now(), last = "";
function view() { const u = lan()[0] ? `http://${lan()[0]}:${PORT}` : ""; return JSON.stringify({ ...S, on: [0, 1, 2, 3].map((k) => [...screens].some((c) => c.game === S.active && c.seat === k)), phones: [...screens].filter((c) => !c.host).length, url: u, local: local ? `http://${local}:${PORT}` : "" }); }
const beat = (c) => c.res.write(`event: beat\ndata: ${Date.now()}\n\n`), tell = (c) => c.res.write(`data: ${last}\n\n`), tellAll = () => { const n = view(); if (n === last) return; last = n; for (const c of screens) tell(c); };
setInterval(() => { for (const c of screens) beat(c); if (screens.size) quiet = Date.now(); else if (Date.now() - quiet > IDLE) process.exit(0); tellAll(); }, 4000);
http.createServer((q, res) => {
  const ip = (q.socket.remoteAddress || "").replace("::ffff:", ""), host = ip === "127.0.0.1" && /^(localhost|127\.0\.0\.1):/.test(q.headers.host || "");
  const out = (code, body, type = "application/json", more = {}) => { res.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", ...more }); res.end(body); };
  let u; try { u = new URL(q.url, "http://x"); } catch (e) { return out(400, "{}"); }
  if (!inside(ip) || !hosts().has((q.headers.host || "").toLowerCase())) return out(403, "{}");   // also stops web pages elsewhere from reaching in under another name
  if (q.method === "GET" && u.pathname === "/ping") return out(200, '{"king":1}', "application/json", { "Access-Control-Allow-Origin": "*" });
  if (q.method === "GET" && u.pathname === "/qr") return out(200, lan()[0] ? qr(`http://${lan()[0]}:${PORT}/`) : "", "image/svg+xml");
  if (q.method === "GET" && u.pathname === "/live") {
    if (screens.size > 60) return out(503, "{}");
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", "X-Accel-Buffering": "no" }); const k = u.searchParams.get("seat"), c = { res, host, seat: k === null || k === "" ? -1 : +k, game: u.searchParams.get("game") };
    beat(c); screens.add(c); q.on("close", () => { screens.delete(c); quiet = Date.now(); tellAll(); }); last = view(); for (const x of screens) tell(x); return; }
  if (q.method === "POST" && u.pathname === "/do") {
    if (q.headers.origin !== `http://${q.headers.host}` || !/^application\/json/.test(q.headers["content-type"] || "")) return out(403, "{}");
    let b = ""; q.on("data", (d) => { b += d; if (b.length > 4000) q.destroy(); }); q.on("end", () => {
      const old = JSON.stringify(S); try { apply(S, JSON.parse(b), host); save(); out(200, '{"ok":1}'); tellAll(); } catch (e) { S = JSON.parse(old); out(e instanceof No ? 409 : 400, JSON.stringify({ why: e instanceof No ? e.message : "bad" })); if (!(e instanceof No) && !(e instanceof SyntaxError)) console.error(e.message); } }); return; }
  const f = q.method === "GET" && Object.hasOwn(FILES, u.pathname) && FILES[u.pathname]; if (!f) return out(404, "{}");
  fs.readFile(path.join(ROOT, f), (e, d) => (e ? out(404, "{}") : out(200, d, TYPES[f.split(".").pop()])));
}).on("error", (e) => { console.error(e.code === "EADDRINUSE" ? `King is already open: http://localhost:${PORT}/board` : e.message); process.exit(1); }).listen(PORT, "0.0.0.0", () => { last = view(); console.log(`King table: http://localhost:${PORT}/board  phones: ${lan()[0] ? `http://${lan()[0]}:${PORT}/` : "no Wi-Fi"}`); });
