// UNESCO・Wikidata・日本語版Wikipediaの一覧を、世界遺産IDで結び付ける。
import { readdirSync } from "node:fs";
import { readJson, WM } from "./lib.mjs";

export const unesco = readJson("data/raw/whc001.json").map((s) => ({ ...s, id: Number(s.id_no) }));
const known = new Set(unesco.map((s) => s.id));
const sparql = (n) => readJson(`${WM}/${n}.json`).results.bindings;
const val = (b, k) => b[k]?.value;
export const fileName = (s) => {
  const t = decodeURIComponent(s).replace(/_/g, " ").replace(/\s+/g, " ").trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const group = (rows, key, value) => {
  const m = new Map();
  for (const r of rows) (m.get(key(r)) ?? m.set(key(r), new Set()).get(key(r))).add(value(r));
  return m;
};
const lastPart = (u) => decodeURIComponent(u.split("/").pop());

const images = group(sparql("wikidata-images").filter((b) => !val(b, "rank").endsWith("DeprecatedRank")),
  (b) => val(b, "item"), (b) => fileName(val(b, "image").split("/").pop()));
const crits = group(sparql("wikidata-criteria"), (b) => val(b, "item"), (b) => val(b, "crit").replace(/[()]/g, ""));
const enwiki = new Map(sparql("wikidata-enwiki").map((b) => [val(b, "item"), lastPart(val(b, "article"))]));

const words = (s) => new Set(s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").match(/[a-z0-9]+/g) ?? []);
const similar = (a, b) => { const x = words(a), y = words(b); let n = 0; for (const w of x) if (y.has(w)) n++; return (2 * n) / (x.size + y.size || 1); };

// 「1314ter」「1133quater」は拡張後の親ID。「1234-001」は構成資産なので除く
const PARENT = /^(\d+)(?:bis|ter|quater|quinquies|rev)*$/;
const nameOf = new Map(unesco.map((s) => [s.id, s.name_en]));
export const items = new Map();
for (const b of sparql("wikidata-items")) {
  const m = PARENT.exec(val(b, "id")); const id = m && Number(m[1]);
  if (!m || !known.has(id)) continue;
  const list = items.get(id) ?? items.set(id, new Map()).get(id), q = val(b, "item");
  if (list.has(q)) continue;
  list.set(q, { q: q.split("/").pop(), ja: val(b, "ja"), en: val(b, "en"), links: Number(val(b, "links")),
    jaArticle: b.article && lastPart(val(b, "article")), enArticle: enwiki.get(q),
    images: [...(images.get(q) ?? [])], criteria: crits.get(q) ?? new Set(), sim: similar(val(b, "en") ?? "", nameOf.get(id)) });
}
for (const [id, m] of items) items.set(id, [...m.values()].sort((a, b) =>
  (b.sim + Math.min(b.links, 60) / 100) - (a.sim + Math.min(a.links, 60) / 100)));

function plain(w) {
  let s = w.replace(/<!--[\s\S]*?-->/g, "").replace(/<ref[^>]*\/>/g, "").replace(/<ref[\s\S]*?<\/ref>/g, "");
  for (let prev; prev !== s;) { prev = s;
    s = s.replace(/\{\{(?:仮リンク|ill|ill2|Ill2)\|([^{}]*)\}\}/g, (_, a) => /(?:^|\|)label=([^|]*)/.exec(a)?.[1] ?? a.split("|")[0])
      .replace(/\{\{(?:lang|Lang)\|[^|]*\|([^{}]*)\}\}/g, "$1").replace(/\{\{(?:読み仮名|ruby|Ruby)\|([^|{}]*)\|[^{}]*\}\}/g, "$1")
      .replace(/\{\{[^{}]*\}\}/g, "").replace(/\[\[(?:[^\[\]|]*\|)?([^\[\]|]*)\]\]/g, "$1"); }
  return s.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").replace(/'{2,}/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}
const ROMAN = ["", "i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];
export const jawiki = new Map();
for (const f of readdirSync(WM).filter((f) => f.startsWith("jawiki-list-") && !/links|search|危機/.test(f.normalize("NFC")))) {
  const text = readJson(`${WM}/${f}`).query.pages[0].revisions[0].slots.main.content;
  for (const row of text.split(/\n\|-/)) {
    const id = Number(/whc\.unesco\.org\/\w+\/list\/(\d+)/.exec(row)?.[1]);
    if (!known.has(id)) continue;
    const cells = row.replace(/^[^|]*\n\|/, "").split("||");
    const img = /\[\[(?:ファイル|File|画像|Image):([^|\]<]+)/i.exec(cells[0])?.[1];
    const link = /\[\[([^\]|#]+)/.exec(cells[1] ?? "")?.[1];
    const crit = cells.slice(2).find((c) => /^\s*\(\d+\)/.test(c));
    const e = jawiki.get(id) ?? jawiki.set(id, { names: [], images: [], links: [], criteria: new Set() }).get(id);
    if (cells[1]) e.names.push(plain(cells[1]));
    if (img) e.images.push(fileName(img));
    if (link) e.links.push(link.replace(/_/g, " "));
    for (const m of (crit ?? "").matchAll(/\((\d+)\)/g)) e.criteria.add(ROMAN[Number(m[1])]);
  }
}
