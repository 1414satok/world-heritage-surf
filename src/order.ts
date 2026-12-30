// 似た遺産が続かない並びを作る。画面と、「今日」の予定を作る scripts/build-today.mjs の両方で使う。
export type Item = { id: number; c: string[]; tg?: number[]; k: string; r: string[]; cr: string[] };

/** 種を決めた乱数（mulberry32）。同じ種なら同じ並びになる。 */
export function random(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const shares = <T,>(a: T[] | undefined, b: T[] | undefined) => !!a && !!b && a.some((x) => b.includes(x));
/** 直前に出たものと似ているほど大きい。近いものほど強く避ける。 */
function likeness(x: Item, recent: Item[]) {
  let p = 0;
  for (let j = 1; j <= Math.min(10, recent.length); j++) {
    const y = recent[recent.length - j];
    if (shares(x.c, y.c)) p += 100 / j;
    if (j <= 6 && shares(x.tg, y.tg)) p += 60 / j;
    if (j <= 3 && shares(x.r, y.r)) p += 6 / j;
    if (j <= 2 && x.k === y.k && x.cr.join() === y.cr.join()) p += 12 / j;
  }
  return p;
}
/** 無作為に混ぜながら、同じ国や同じテーマの遺産を離して並べる。before は先に出ているもの。 */
export function spread<T extends Item>(items: T[], rand: () => number, before: Item[] = []): T[] {
  const pool = [...items], recent: Item[] = before.slice(-10), out: T[] = [];
  while (pool.length) {
    let best = 0, low = Infinity;
    const all = pool.length <= 60;
    for (let i = 0; i < (all ? pool.length : 60) && low > 0; i++) {
      const at = all ? i : Math.floor(rand() * pool.length), p = likeness(pool[at], recent) + (all ? rand() : 0);
      if (p < low) { low = p; best = at; }
    }
    const x = pool[best]; pool[best] = pool[pool.length - 1]; pool.pop();
    out.push(x); recent.push(x); if (recent.length > 10) recent.shift();
  }
  return out;
}
