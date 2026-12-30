// 解説を書くための資料を集める: node scripts/fetch-sources.mjs 661 662 ...
// UNESCOの本文、日本語版・英語版Wikipediaの記事を data/raw/sources/<ID>.md にまとめる。
import { mkdirSync, writeFileSync } from "node:fs";
import { cached } from "./lib.mjs";
import { unesco, items, jawiki } from "./join.mjs";
// 遺産そのものの記事が別にある場合の追加
const EXTRA = { 668: ["en:Angkor", "en:Angkor Wat", "ja:アンコール・ワット", "ja:バイヨン"], 274: ["ja:マチュ・ピチュ", "en:Machu Picchu"], 1237: ["en:Dolomites", "en:Marmolada"], 371: ["en:The Iron Bridge", "ja:アイアンブリッジ (橋)"], 1321: ["en:Villa Savoye", "ja:サヴォア邸", "ja:国立西洋美術館"] };
mkdirSync("data/raw/sources", { recursive: true });
for (const id of process.argv.slice(2).map(Number)) {
  const s = unesco.find((x) => x.id === id), it = items.get(id), out = [`# ${id} ${s.name_en}`, `登録年 ${s.date_inscribed} / 変更 ${s.secondary_dates} / 基準の列 ${s.criteria_txt} / 面積(ha) ${s.area_hectares} / 構成資産 ${s.components_count}`,
    `## [UNESCO概要] https://whc.unesco.org/en/list/${id}`, s.short_description_en, `## [UNESCO本文] https://whc.unesco.org/en/list/${id}`, s.justification_en];
  const pages = [...new Set([...it.map((x) => x.jaArticle && "ja:" + x.jaArticle.replace(/_/g, " ")), ...(jawiki.get(id)?.links ?? []).map((l) => "ja:" + l), ...it.map((x) => x.enArticle && "en:" + x.enArticle.replace(/_/g, " ")), ...(EXTRA[id] ?? [])].filter(Boolean))];
  const seen = new Set();
  for (const p of pages) {
    const lang = p.slice(0, 2), title = p.slice(3);
    const r = await cached(`articles/${lang}-${title.replace(/[^\p{L}\p{N}]+/gu, "_")}`, `https://${lang}.wikipedia.org/w/api.php`,
      { action: "query", format: "json", formatversion: "2", prop: "extracts|revisions", rvprop: "ids|timestamp", explaintext: "1", redirects: "1", titles: title });
    const a = r.query.pages[0]; if (!a.extract || seen.has(lang + a.title)) continue; seen.add(lang + a.title);
    out.push(`## [Wikipedia ${lang}] https://${lang}.wikipedia.org/wiki/${encodeURIComponent(a.title.replace(/ /g, "_"))} （版 ${a.revisions[0].revid}）`, a.extract);
  }
  writeFileSync(`data/raw/sources/${id}.md`, out.join("\n\n") + "\n");
  console.log(id, s.name_en, [...seen].join(" / "), out.join("").length);
}
