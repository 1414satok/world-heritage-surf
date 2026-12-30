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
const { start, order } = readJson("data/today.json");
// 解説は data/content/<ID>.json に1件ずつ置く
const content = (id) => (existsSync(`data/content/${id}.json`) ? readJson(`data/content/${id}.json`) : undefined);
const hook = (id) => { const c = content(id); return c?.checked ? { h: c.hook } : {}; }; // 一言は照合済みのものだけ
writeJson("public/data/index.json", { countries, today: { start, order }, tags: tags.map((t) => [t.axis, t.name]), sites: sites.map((s) => { const p = s.photos[0]; return {
  id: s.id, ja: s.nameJa, ...(YOMI[s.id] ? { yo: YOMI[s.id] } : {}), en: s.nameEn, c: s.countries, ...(s.countries.length ? {} : { cn: NOTE[s.id] ?? s.countryNote }),
  r: s.regions, k: s.category, cr: s.criteria, y: s.yearInscribed, ...(s.inDanger ? { d: 1 } : {}), lat: s.lat, lng: s.lng,
  ...(tagOf(s.id).length ? { tg: tagOf(s.id) } : {}), ...hook(s.id), ...(p ? { t: p.thumbUrl, f: p.fit, ...(p.focus ? { o: p.focus } : {}) } : {}) }; }) });
// 地図の地点（複数の地点をもつ遺産だけ）: 名前、緯度、経度、資産の数
const places = readJson("data/places.json");
writeJson("public/data/places.json", Object.fromEntries(Object.entries(places).map(([id, p]) => [id, p.places.map((q) => [q.name, q.lat, q.lng, q.n])])));
const parts = Array.from({ length: 16 }, () => ({}));
for (const s of sites) parts[s.id % 16][s.id] = { nameJaSource: s.nameJaSource, extensions: s.extensions, criteriaAdded: s.criteriaAdded, locationNote: places[s.id] ? undefined : s.locationNote, photos: s.photos, links: s.links, content: content(s.id) };
parts.forEach((p, i) => writeJson(`public/data/detail-${i}.json`, p));
