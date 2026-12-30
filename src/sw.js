// アプリ本体とデータは先に全部保存し、写真は見たものだけを上限つきで残す。
// __VERSION__ と __FILES__ はビルド時に入る（vite.config.ts）。
const VERSION = "__VERSION__", FILES = __FILES__;
const PREFIX = "whs-shell-", SHELL = PREFIX + VERSION, PHOTOS = "whs-photos";
const LIMIT = 150 * 1024 * 1024, BASE = new URL("./", self.location).href;

self.addEventListener("install", (e) => e.waitUntil((async () => {
  const c = await caches.open(SHELL);
  for (let i = 0; i < FILES.length; i += 6) await Promise.all(FILES.slice(i, i + 6).map(async (f) => {
    const r = await fetch(BASE + f, { cache: "no-cache" });
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    await c.put(BASE + f, r);
  }));
})()));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== SHELL) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("message", (e) => { if (e.data === "update") self.skipWaiting(); });

let sizes; // 写真のURLと大きさ。古い順
async function load() {
  if (!sizes) sizes = (async () => { const c = await caches.open(PHOTOS), m = new Map();
    for (const q of await c.keys()) m.set(q.url, Number((await c.match(q))?.headers.get("x-size")) || 0); return m; })();
  return sizes;
}
async function keep(url, res) {
  const blob = await res.blob(), c = await caches.open(PHOTOS), m = await load();
  if (blob.size > LIMIT / 10) return;
  await c.put(url, new Response(blob, { headers: { "Content-Type": blob.type, "x-size": String(blob.size), "Access-Control-Allow-Origin": "*" } }));
  m.delete(url); m.set(url, blob.size);
  let total = 0; for (const n of m.values()) total += n;
  for (const [u, n] of m) { if (total <= LIMIT) break; if (u === url) continue; await c.delete(u); m.delete(u); total -= n; }
}
async function photo(e) {
  const url = e.request.url, hit = await (await caches.open(PHOTOS)).match(url);
  if (hit) return hit;
  const res = await fetch(url, { mode: "cors", credentials: "omit" });
  if (res.ok) e.waitUntil(keep(url, res.clone()).catch(() => {}));
  return res;
}
self.addEventListener("fetch", (e) => {
  const { request: q } = e, u = new URL(q.url);
  if (q.method !== "GET") return;
  if (/^(thumb|upload)\.wikimedia\.org$/.test(u.host)) { e.respondWith(photo(e)); return; }
  if (!q.url.startsWith(BASE)) return;
  e.respondWith((async () => {
    const c = await caches.open(SHELL);
    const hit = q.mode === "navigate" && (u.href.split(/[?#]/)[0] === BASE || u.pathname.endsWith("/index.html")) ? await c.match(BASE + "index.html") : await c.match(u.origin + u.pathname);
    return hit ?? fetch(q);
  })());
});
