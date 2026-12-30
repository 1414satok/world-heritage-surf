// 見た目の見本に使う数件だけ、Wikidata / Wikipedia / Commons から取得する。
// 結果は data/raw/wikimedia/ に保存し、あれば取り直さない。
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";

const UA = "world-heritage-surf/0.1 (+https://github.com/1414satok)";
const DIR = "data/raw/wikimedia";
const IDS = [661, 357, 1, 274, 98, 80, 326, 688];
mkdirSync(DIR, { recursive: true });

async function cached(name, url) {
  const file = `${DIR}/${name}.json`;
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const json = await res.json();
  if (json.error) throw new Error(JSON.stringify(json.error));
  writeFileSync(file, JSON.stringify(json));
  await new Promise((r) => setTimeout(r, 1000));
  return json;
}

const query = `SELECT ?id ?item ?itemLabel ?image ?article WHERE {
  VALUES ?id { ${IDS.map((i) => `"${i}"`).join(" ")} }
  ?item wdt:P757 ?id .
  OPTIONAL { ?item wdt:P18 ?image }
  OPTIONAL { ?article schema:about ?item ; schema:isPartOf <https://ja.wikipedia.org/> }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "ja,en" }
}`;
const wd = await cached("samples-wikidata",
  "https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(query));
const rows = wd.results.bindings.map((b) => ({
  id: b.id.value, label: b.itemLabel.value,
  file: b.image && decodeURIComponent(b.image.value.split("/").pop()),
  article: b.article && decodeURIComponent(b.article.value.split("/").pop()),
}));
console.table(rows);

const titles = [...new Set(rows.filter((r) => r.file).map((r) => "File:" + r.file))].join("|");
for (const w of [1280, 500]) {
  const q = new URLSearchParams({ action: "query", format: "json", formatversion: "2", titles,
    prop: "imageinfo", iiprop: "url|size|extmetadata", iiurlwidth: String(w) });
  const r = await cached(`samples-commons-${w}`, "https://commons.wikimedia.org/w/api.php?" + q);
  if (w === 1280) for (const p of r.query.pages) {
    const i = p.imageinfo?.[0];
    console.log(p.title, i && `${i.width}x${i.height} ${i.extmetadata.LicenseShortName?.value} ${i.thumburl}`);
  }
}
for (const r of new Map(rows.filter((r) => r.article).map((r) => [r.article, r])).values()) {
  const q = new URLSearchParams({ action: "query", format: "json", formatversion: "2", titles: r.article,
    prop: "extracts", explaintext: "1", redirects: "1" });
  await cached(`samples-jawiki-${r.id}-${r.article.replace(/[^\p{L}\p{N}]/gu, "_")}`, "https://ja.wikipedia.org/w/api.php?" + q);
}
