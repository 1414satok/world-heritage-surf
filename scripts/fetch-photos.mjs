// 写真の候補（Wikidata、日本語版一覧、記事の代表画像）を集め、Commonsから作者・ライセンス・URLを取得する。
import { cached, chunk } from "./lib.mjs";
import { unesco, items, jawiki, fileName } from "./join.mjs";
import { createHash } from "node:crypto";

const base = { action: "query", format: "json", formatversion: "2" };
const key = (a) => createHash("sha1").update(a.join("|")).digest("hex").slice(0, 10);

export async function pageImages(lang, titles) {
  const out = new Map();
  for (const c of chunk([...new Set(titles)].sort(), 50)) {
    const r = await cached(`pageimages/${lang}-${key(c)}`, `https://${lang}.wikipedia.org/w/api.php`,
      { ...base, prop: "pageimages", piprop: "name", pilicense: "free", pilimit: "50", redirects: "1", titles: c.join("|") });
    const byTitle = new Map((r.query.pages ?? []).map((p) => [p.title, p.pageimage && fileName(p.pageimage)]));
    const next = new Map([...(r.query.normalized ?? []), ...(r.query.redirects ?? [])].map((x) => [x.from, x.to]));
    for (const t of c) { let k = t; for (let i = 0; i < 4 && next.has(k); i++) k = next.get(k); if (byTitle.get(k)) out.set(t, byTitle.get(k)); }
  }
  return out;
}
export async function imageInfo(files) {
  const out = new Map();
  for (const c of chunk([...new Set(files)].sort(), 50)) {
    for (const w of [500, 1920]) {
      const r = await cached(`imageinfo/${w}-${key(c)}`, "https://commons.wikimedia.org/w/api.php",
        { ...base, prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiextmetadatalanguage: "en", iiurlwidth: String(w), redirects: "1", titles: c.map((f) => "File:" + f).join("|") });
      const pages = new Map(r.query.pages.map((p) => [p.title, p.imageinfo?.[0]]));
      const next = new Map([...(r.query.normalized ?? []), ...(r.query.redirects ?? [])].map((x) => [x.from, x.to]));
      for (const f of c) { let k = "File:" + f; for (let i = 0; i < 4 && next.has(k); i++) k = next.get(k);
        const i = pages.get(k); if (i) out.set(f, { ...out.get(f), file: k.slice(5), [w]: i }); }
    }
  }
  return out;
}
export async function candidates() {
  const primary = (id) => items.get(id)?.[0];
  const ja = await pageImages("ja", unesco.flatMap((s) => [primary(s.id)?.jaArticle?.replace(/_/g, " "), jawiki.get(s.id)?.links[0]].filter(Boolean)));
  const en = await pageImages("en", unesco.flatMap((s) => primary(s.id)?.enArticle?.replace(/_/g, " ") ?? []));
  const out = new Map();
  for (const s of unesco) {
    const m = new Map(), add = (f, src) => f && (m.get(f) ?? m.set(f, []).get(f)).push(src);
    (items.get(s.id) ?? []).forEach((it, k) => it.images.forEach((f) => add(f, k ? "wikidata-other" : "wikidata")));
    new Set(jawiki.get(s.id)?.images).forEach((f) => add(f, "jawiki-list"));
    const p = primary(s.id);
    add(ja.get(jawiki.get(s.id)?.links[0]) ?? ja.get(p?.jaArticle?.replace(/_/g, " ")), "jawiki-article");
    add(en.get(p?.enArticle?.replace(/_/g, " ")), "enwiki-article");
    out.set(s.id, m);
  }
  return out;
}
if (import.meta.filename === process.argv[1]) {
  const c = await candidates(), files = [...c.values()].flatMap((m) => [...m.keys()]);
  const info = await imageInfo(files);
  console.log({ sites: c.size, none: [...c].filter(([, m]) => !m.size).map(([i]) => i), files: new Set(files).size, found: info.size });
  const v = [...info.values()][0]; console.log(v[1920].thumburl, v[500].thumburl, Object.keys(v[1920].extmetadata));
}
