import { useSyncExternalStore } from "react";

/** 端末内の記録。値は印を付けた時刻（ミリ秒）。形を変えるときは version を上げ、読み込み時に移す。 */
export type Mark = "fav" | "been" | "want" | "seen";
export type Records = { version: 1 } & Record<Mark, Record<string, number>>;
const KEY = "world-heritage-surf:records", MARKS: Mark[] = ["fav", "been", "want", "seen"];
const empty = (): Records => ({ version: 1, fav: {}, been: {}, want: {}, seen: {} });

export function parseRecords(raw: string): Records {
  const j = JSON.parse(raw);
  if (!j || typeof j !== "object" || j.version !== 1) throw new Error("この形式の記録は読み込めません。");
  const out = empty();
  for (const m of MARKS) for (const [id, t] of Object.entries(j[m] ?? {})) if (/^\d+$/.test(id) && typeof t === "number" && t > 0) out[m][id] = t;
  return out;
}
function read(): Records {
  const raw = localStorage.getItem(KEY);
  if (!raw) return empty();
  try { return parseRecords(raw); }
  catch { localStorage.setItem(`${KEY}:backup-${Date.now()}`, raw); return empty(); } // 読めない記録も捨てない
}
let state: Records, failed = false;
try { state = read(); } catch { state = empty(); failed = true; }
const subs = new Set<() => void>();
function commit(next: Records) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); failed = false; } catch { failed = true; }
  subs.forEach((f) => f());
}
addEventListener("storage", (e) => { if (e.key === KEY) { state = read(); subs.forEach((f) => f()); } });

export const useRecords = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state);
export const saveFailed = () => failed;
export function toggle(mark: Mark, id: number) {
  const m = { ...state[mark] };
  if (m[id]) delete m[id]; else m[id] = Date.now();
  commit({ ...state, [mark]: m });
}
export function markSeen(id: number) { if (!state.seen[id]) commit({ ...state, seen: { ...state.seen, [id]: Date.now() } }); }
/** 読み込んだ記録を今の記録に足す。両方にあるものは古い時刻を残す。 */
export function mergeRecords(add: Records) {
  const next = { ...state }; let n = 0;
  for (const m of MARKS) { next[m] = { ...state[m] }; for (const [id, t] of Object.entries(add[m])) { if (!next[m][id]) n++; next[m][id] = Math.min(next[m][id] ?? t, t); } }
  commit(next); return n;
}
export const exportRecords = () => JSON.stringify({ app: "world-heritage-surf", exportedAt: new Date().toISOString(), ...state }, null, 1);
