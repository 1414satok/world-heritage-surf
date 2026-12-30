import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export const UA = "world-heritage-surf/0.1 (+https://github.com/1414satok)";
export const WM = "data/raw/wikimedia";
export const readJson = (f) => JSON.parse(readFileSync(f, "utf8"));
export function writeJson(f, v, indent) {
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f + ".tmp", JSON.stringify(v, null, indent) + "\n");
  renameSync(f + ".tmp", f); // 途中で止まっても壊れたファイルを残さない
}
export const chunk = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 保存済みならそれを返す。なければ1件ずつ間隔を空けて取得し、保存する。 */
export async function cached(name, url, params) {
  const file = `${WM}/${name}.json`;
  if (existsSync(file)) return readJson(file);
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { method: "POST", body: new URLSearchParams(params),
      headers: { "User-Agent": UA, Accept: "application/json" } });
    if (res.ok) {
      const json = await res.json();
      if (!json.error) { writeJson(file, json); await sleep(700); return json; }
      if (!/maxlag|too-busy|ratelimited/.test(json.error.code) || attempt >= 5) throw new Error(`${name}: ${JSON.stringify(json.error)}`);
    } else if (![429, 500, 502, 503, 504].includes(res.status) || attempt >= 5) {
      throw new Error(`${name}: HTTP ${res.status}`);
    }
    await sleep((Number(res.headers.get("retry-after")) || 5 * attempt) * 1000);
  }
}
