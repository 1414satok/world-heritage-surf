// data/sites.json から、アプリが読む軽い一覧と詳細（16分割）を public/data/ に作る。
import { existsSync, rmSync } from "node:fs";
import { readJson, writeJson } from "./lib.mjs";
const sites = readJson("data/sites.json");
// 国名はUNESCOの記載に合わせる。環境で表記が変わらないよう、ここで決めて配る
const NAMES = { CD: "コンゴ民主共和国", CG: "コンゴ共和国", KP: "朝鮮民主主義人民共和国", MM: "ミャンマー", PS: "パレスチナ国", GB: "イギリス" };
const ja = new Intl.DisplayNames("ja", { type: "region" }), en = new Intl.DisplayNames("en", { type: "region" });
const codes = [...new Set(sites.flatMap((s) => s.countries))].sort();
const countries = Object.fromEntries(codes.map((c) => [c, [NAMES[c] ?? ja.of(c), en.of(c)]]));
const YOMI = readJson("data/yomi.json"); // 日本の遺産の読みと通称（検索用）
const NOTE = { 148: "エルサレム（ヨルダンによる申請）" };
rmSync("public/data", { recursive: true, force: true });
const tags = readJson("data/tags.json");
const tagOf = (id) => tags.flatMap((t, i) => (t.sites.includes(id) ? [i] : []));
writeJson("public/data/index.json", { countries, tags: tags.map((t) => [t.axis, t.name]), sites: sites.map((s) => { const p = s.photos[0]; return {
  id: s.id, ja: s.nameJa, ...(YOMI[s.id] ? { yo: YOMI[s.id] } : {}), en: s.nameEn, c: s.countries, ...(s.countries.length ? {} : { cn: NOTE[s.id] ?? s.countryNote }),
  r: s.regions, k: s.category, cr: s.criteria, y: s.yearInscribed, ...(s.inDanger ? { d: 1 } : {}), lat: s.lat, lng: s.lng,
  ...(tagOf(s.id).length ? { tg: tagOf(s.id) } : {}), ...(p ? { t: p.thumbUrl, f: p.fit, ...(p.focus ? { o: p.focus } : {}) } : {}) }; }) });
// 解説は data/content/<ID>.json に1件ずつ置く
const content = (id) => (existsSync(`data/content/${id}.json`) ? readJson(`data/content/${id}.json`) : undefined);
const parts = Array.from({ length: 16 }, () => ({}));
for (const s of sites) parts[s.id % 16][s.id] = { nameJaSource: s.nameJaSource, extensions: s.extensions, criteriaAdded: s.criteriaAdded, locationNote: s.locationNote, photos: s.photos, links: s.links, content: content(s.id) };
parts.forEach((p, i) => writeJson(`public/data/detail-${i}.json`, p));
