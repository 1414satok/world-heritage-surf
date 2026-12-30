// npm run check:data : data/sites.json を調べ、件数を報告する。誤りがあれば終了コード1。
import { feature } from "topojson-client";
import { geoContains, geoDistance } from "d3-geo";
import countries from "i18n-iso-countries";
import { createRequire } from "node:module";
import { existsSync, readdirSync } from "node:fs";
import { readJson } from "./lib.mjs";

const EXPECTED = 1273, REGIONS = ["Asia and the Pacific", "Europe and North America", "Arab States", "Africa", "Latin America and the Caribbean"];
const sites = readJson("data/sites.json"), ids = new Set(sites.map((s) => s.id));
const errors = [], notes = [];
const list = (a, f = (s) => `${s.id} ${s.nameJa}`) => a.map((s) => `    ${f(s)}`).join("\n");
const err = (label, a, f) => a.length && errors.push(`${label}: ${a.length}件\n${list(a, f)}`);
const note = (label, a, f) => notes.push(`${label}: ${a.length}件${a.length ? "\n" + list(a, f) : ""}`);

if (sites.length !== EXPECTED) errors.push(`総数が${EXPECTED}件ではない: ${sites.length}件`);
if (ids.size !== sites.length) errors.push(`IDの重複: ${sites.length - ids.size}件`);
err("必須項目の欠け", sites.filter((s) => !s.nameEn || !s.nameJa || !s.regions?.length || s.regions.some((r) => !REGIONS.includes(r)) || !s.links.unesco || !(s.yearInscribed >= 1978)
  || !["cultural", "natural", "mixed"].includes(s.category)));
const NAT = new Set(["vii", "viii", "ix", "x"]);
err("種別と登録基準が合わない", sites.filter((s) => s.criteria.length && (s.category === "mixed") !== (s.criteria.some((c) => NAT.has(c)) && s.criteria.some((c) => !NAT.has(c)))
  || (s.category === "cultural" && s.criteria.some((c) => NAT.has(c))) || (s.category === "natural" && s.criteria.some((c) => !NAT.has(c)))), (s) => `${s.id} ${s.nameJa} ${s.category} ${s.criteria}`);
err("登録基準がない遺産", sites.filter((s) => !s.criteria.length));
notes.push(`登録基準(vi)を補った遺産: ${sites.filter((s) => s.criteriaAdded).length}件（一覧は docs/criteria-vi.md）`);
err("(vi)の根拠が2つ未満", sites.filter((s) => s.criteria.includes("vi") && !(s.criteriaAdded?.basis.length >= 2)));
note("代表地点を使っている遺産", sites.filter((s) => s.locationNote), (s) => `${s.id} ${s.nameJa}: ${s.locationNote.name}`);
note("国コードがない遺産", sites.filter((s) => !s.countries.length), (s) => `${s.id} ${s.nameJa}（UNESCOの記載: ${s.countryNote}）`);
note("座標がない遺産", sites.filter((s) => s.lat == null));
err("座標が範囲外", sites.filter((s) => s.lat != null && (Math.abs(s.lat) > 90 || Math.abs(s.lng) > 180 || (!s.lat && !s.lng))));

const topo = createRequire(import.meta.url)("world-atlas/countries-50m.json");
const shapes = new Map();
for (const f of feature(topo, topo.objects.countries).features) { const c = countries.numericToAlpha2(f.id); if (c) shapes.set(c, [...(shapes.get(c) ?? []), f]); }
const km = (s) => {
  const p = [s.lng, s.lat], fs = s.countries.flatMap((c) => shapes.get(c) ?? []);
  if (!fs.length) return null;
  if (fs.some((f) => geoContains(f, p))) return 0;
  let best = Infinity; const walk = (c) => { if (typeof c[0] === "number") best = Math.min(best, geoDistance(c, p)); else c.forEach(walk); };
  fs.forEach((f) => walk(f.geometry.coordinates)); return Math.round(best * 6371);
};
const far = sites.filter((s) => s.lat != null && s.countries.length).map((s) => ({ ...s, km: km(s) }));
note("座標が登録国の陸地から100km以上離れている遺産（海域や海外領土を含む）", far.filter((s) => s.km >= 100), (s) => `${s.id} ${s.nameJa} [${s.countries}] ${s.lat},${s.lng} 約${s.km}km`);
note("国の形がなく座標を照合できない遺産", far.filter((s) => s.km == null));

note("日本語名がない遺産", sites.filter((s) => !s.nameJaSource), (s) => `${s.id} ${s.nameEn}`);
note("写真がない遺産", sites.filter((s) => !s.photos.length));
err("ライセンス情報がない写真", sites.filter((s) => s.photos.some((p) => !p.license || !p.pageUrl)));
const FREE_OF_CREDIT = /^(public domain|pd|cc0)/i, noAuthor = (s) => s.photos.some((p) => p.author === "作者の記載なし" && !FREE_OF_CREDIT.test(p.license));
err("作者の記載がない写真（パブリックドメインとCC0を除く）", sites.filter(noAuthor));
err("Commons以外の写真", sites.filter((s) => s.photos.some((p) => ![p.thumbUrl, p.largeUrl].every((u) => /^https:\/\/(upload|thumb)\.wikimedia\.org\/wikipedia\/commons\//.test(u)))));
err("relatedの指す先がない", sites.filter((s) => s.content?.related.some((r) => !ids.has(r.id))));

note("複数の地域にまたがる遺産", sites.filter((s) => s.regions.length > 1), (s) => `${s.id} ${s.nameJa}: ${s.regions.join(" / ")}`);
if (sites.find((s) => s.id === 1321).regions.length !== 3) errors.push("ル・コルビュジエの建築作品が3つの地域に入っていない");

// 地図の地点（data/places.json）
const places = readJson("data/places.json"), multi = Object.entries(places).map(([id, p]) => ({ id: Number(id), nameJa: sites.find((s) => s.id === Number(id))?.nameJa, ...p }));
const has = (id, word) => places[id].places.findIndex((p) => p.parts.some((x) => x.includes(word)));
err("地点の指す遺産がない", multi.filter((m) => !ids.has(m.id)));
err("地点が1つだけ、または30を超える", multi.filter((m) => m.places.length < 2 || m.places.length > 30));
err("地点の端から端までが上限を超える", multi.filter((m) => m.places.some((p) => p.km > (m.limit ?? 50))));
err("地点の名前が日本語でない、または重なる", multi.filter((m) => new Set(m.places.map((p) => p.name)).size !== m.places.length || m.places.some((p) => !/[ぁ-んァ-ヶ一-龠]/.test(p.name) || /[A-Za-z]{3}/.test(p.name))));
err("地点の座標が範囲外", multi.filter((m) => m.places.some((p) => !(Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180))));
for (const [id, name] of [[688, "古都京都"], [1593, "百舌鳥・古市"], [734, "白川郷・五箇山"]]) if (places[id]) errors.push(`${name}が1か所になっていない`);
if (has(1484, "Mietsu") < 0 || has(1484, "Mietsu") === has(1484, "Glover")) errors.push("明治日本の産業革命遺産で、三重津（佐賀）と長崎が分かれていない");
notes.push(`複数の地点をもつ遺産: ${multi.length}件、地点は合わせて${multi.reduce((n, m) => n + m.places.length, 0)}か所`);
note("距離の上限を50kmより広げてまとめた遺産", multi.filter((m) => m.limit > 50), (m) => `${m.id} ${m.nameJa}: ${m.limit}km、${m.places.length}か所`);

const today = readJson("data/today.json");
err("「今日」の予定に、照合済みの解説がない遺産がある", [...new Set(today.order)].filter((i) => !existsSync(`data/content/${i}.json`) || !readJson(`data/content/${i}.json`).checked).map((id) => ({ id, nameJa: "" })));
err("照合済みなのに「今日」の予定にない（npm run build:today）", readdirSync("data/content").filter((f) => f.endsWith(".json") && readJson(`data/content/${f}`).checked && !today.order.includes(parseInt(f))).map((f) => ({ id: parseInt(f), nameJa: "" })));

const tags = readJson("data/tags.json");
err("タグの指す先がない、または1件だけ", tags.filter((t) => t.sites.length < 2 || t.sites.some((i) => !ids.has(i))), (t) => t.name);
if (new Set(tags.map((t) => t.name)).size !== tags.length) errors.push("タグ名の重複");
const count = (f) => Object.entries(sites.reduce((n, s) => { for (const k of [f(s)].flat()) n[k] = (n[k] ?? 0) + 1; return n; }, {})).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join("、");
console.log(`総数 ${sites.length}件、国 ${new Set(sites.flatMap((s) => s.countries)).size}、危機遺産 ${sites.filter((s) => s.inDanger).length}件
種別: ${count((s) => s.category)}
地域: ${count((s) => s.regions)}
登録基準: ${count((s) => s.criteria)}
日本語名の出どころ: ${count((s) => s.nameJaSource ?? "なし")}
写真のライセンス: ${count((s) => s.photos.map((p) => p.license))}

${notes.join("\n")}

${errors.length ? "誤り\n" + errors.join("\n") : "誤り: 0件"}`);
process.exitCode = errors.length ? 1 : 0;
