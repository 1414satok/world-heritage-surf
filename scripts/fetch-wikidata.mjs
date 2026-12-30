// 世界遺産ID（P757）が付いたWikidataの項目を全部取得する。
import { cached } from "./lib.mjs";
const EP = "https://query.wikidata.org/sparql";
const run = (name, query) => cached(name, EP, { query, format: "json" });
const items = await run("wikidata-items", `SELECT ?item ?id ?ja ?en ?article ?coord ?links WHERE {
  ?item wdt:P757 ?id ; wikibase:sitelinks ?links .
  OPTIONAL { ?item rdfs:label ?ja FILTER(LANG(?ja) = "ja") }
  OPTIONAL { ?item rdfs:label ?en FILTER(LANG(?en) = "en") }
  OPTIONAL { ?article schema:about ?item ; schema:isPartOf <https://ja.wikipedia.org/> }
  OPTIONAL { ?item wdt:P625 ?coord }
}`);
const images = await run("wikidata-images", `SELECT ?item ?image ?rank WHERE {
  ?item wdt:P757 ?id ; p:P18 ?st . ?st ps:P18 ?image ; wikibase:rank ?rank . }`);
const cats = await run("wikidata-commonscat", `SELECT ?item ?cat WHERE { ?item wdt:P757 ?id ; wdt:P373 ?cat . }`);
console.log({ items: items.results.bindings.length, images: images.results.bindings.length, cats: cats.results.bindings.length });
