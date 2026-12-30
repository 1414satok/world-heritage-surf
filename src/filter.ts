import { normalize, type Category, type Data, type Site } from "./data";
import type { Records } from "./store";

export type Show = "" | "fav" | "been" | "want" | "seen" | "unseen";
export type Filter = { cat: Category[]; crit: string[]; region: string; country: string; from: string; to: string; danger: boolean; show: Show; tag: string };
export type Sort = "new" | "old" | "name" | "country";
export const NO_FILTER: Filter = { cat: [], crit: [], region: "", country: "", from: "", to: "", danger: false, show: "", tag: "" };
export const YEARS = { min: 1978, max: 2026 };

export const filterCount = (f: Filter) => [f.cat.length, f.crit.length, f.region, f.country, f.from || f.to, f.danger, f.show, f.tag].filter(Boolean).length;
export function applyFilter(d: Data, f: Filter, rec: Records): Site[] {
  const from = Number(f.from) || 0, to = Number(f.to) || 9999, [lo, hi] = from > to ? [to, from] : [from, to];
  const tag = f.tag ? d.tags.findIndex((t) => t[1] === f.tag) : -1;
  return d.sites.filter((s) => (!f.tag || !!s.tg?.includes(tag)) && (!f.cat.length || f.cat.includes(s.k)) && f.crit.every((c) => s.cr.includes(c))
    && (!f.region || s.r.includes(f.region)) && (!f.country || s.c.includes(f.country)) && s.y >= lo && s.y <= hi && (!f.danger || s.d)
    && (!f.show || (f.show === "unseen" ? !rec.seen[s.id] : !!rec[f.show][s.id])));
}
export function search(list: Site[], q: string) {
  const words = q.split(/[\s　]+/).map(normalize).filter(Boolean);
  return words.length ? list.filter((s) => words.every((w) => s.key.includes(w))) : list;
}
const ja = new Intl.Collator("ja", { numeric: true });
export function sortSites(list: Site[], sort: Sort, d: Data) {
  const name = (s: Site) => (s.c.length ? d.countries[s.c[0]][0] : s.cn ?? "");
  const by: Record<Sort, (a: Site, b: Site) => number> = {
    new: (a, b) => b.y - a.y || b.id - a.id, old: (a, b) => a.y - b.y || a.id - b.id,
    name: (a, b) => ja.compare(a.ja, b.ja), country: (a, b) => ja.compare(name(a), name(b)) || a.y - b.y,
  };
  return [...list].sort(by[sort]);
}
