// 取得済みの元データと data/overrides.json から、data/sites.json と確認用の data/build/review.json を作る。
import { existsSync, writeFileSync } from "node:fs";
import { readJson, writeJson } from "./lib.mjs";
import { unesco, items, jawiki } from "./join.mjs";
import { autoFit } from "../src/photoFit.ts";
import { candidates, imageInfo } from "./fetch-photos.mjs";

const overrides = existsSync("data/overrides.json") ? readJson("data/overrides.json") : {};
// 選んだ写真を目で見た結果（差し替え、気になる点、見た写真）
const notes = existsSync("data/photo-notes.json") ? readJson("data/photo-notes.json") : { picks: {}, concerns: {}, looked: {} };
const LOCATIONS = readJson("data/locations.json"); // 座標がない遺産の代表地点
const ORDER = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];
const text = (h = "") => h.replace(/<(style|script)[\s\S]*?<\/\1>/g, "").replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"')
  .replace(/&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;|&#160;/g, " ").replace(/\s+/g, " ").trim();

function criteria(s) {
  const c = s.criteria_txt?.match(/[ivx]+/g) ?? [];
  // 書き出しデータの列には (vi) が1件もない。UNESCOの本文、Wikidata、日本語版一覧の2つ以上が一致したときだけ加える
  const basis = [/[Cc]riteri(on|a)[^.:]{0,40}\(?\bvi\b\)?/.test(s.justification_en ?? "") && "unesco-text",
    items.get(s.id).some((i) => i.criteria.has("vi")) && "wikidata", jawiki.get(s.id)?.criteria.has("vi") && "jawiki"].filter(Boolean);
  const add = basis.length >= 2 && !c.includes("vi");
  if (add) c.push("vi");
  return { list: ORDER.filter((x) => c.includes(x)), basis, add };
}
/** 構成資産が散らばると平均の座標が海上などになるため、平均に最も近い実在の地点を使う。 */
function location(s) {
  const pts = [];
  const walk = (c) => (typeof c?.[0] === "number" ? pts.push(c) : c?.forEach(walk));
  walk(s.coordinates?.geometry?.coordinates);
  const g = s.geo_point_2d; if (!g || !pts.length) return null;
  const d = ([x, y]) => ((x - g.lon) * Math.cos((g.lat * Math.PI) / 180)) ** 2 + (y - g.lat) ** 2;
  const [lng, lat] = pts.reduce((a, b) => (d(b) < d(a) ? b : a));
  return { lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) };
}
const FREE = /^(cc[ -]?(by|sa|0|zero|pd)|licence ouverte|public domain|pd\b|attribution|no restrictions|gfdl|fal|copyrighted free use|ogl|kogl|godl|cecill|mit\b|free art|bsd|apache|gpl|lgpl|agpl|dl-de|nlod|odbl|open government)/i;
const BAD = [
  ["map", /\b(maps?|locator|location map|karte|carte|mapa|plan of|floor ?plan|plano|grundriss|topograph\w*|satellite|landsat|sentinel|from space|nasa|esa|iss\d*)\b|地図|位置図/i],
  ["logo", /\b(logo|emblem|coat of arms|flag of|seal of|icon|wappen|blason|escudo)\b|ロゴ|紋章/i],
  ["plaque", /\b(plaque|plaques|signs?|signboard|information board|inscription plate|marker|placa|tafel|schild)\b|銘板|石碑|看板/i],
  ["old", /\b(engravings?|lithograph\w*|etching|drawings?|sketch|painting by|paintings of|woodcut|illustrations?|postcards?|photochrom\w*|stamps?|banknote|1[5-8]\d\d (?:paintings|drawings|engravings|maps|photographs|books))\b|版画|絵葉書/i],
];
const shape = (i) => i.width / i.height;
function inspect(file, info) {
  const i = info?.[1920]; if (!i) return { file, missing: true, flags: ["missing"] };
  const m = i.extmetadata ?? {}, flags = [];
  const license = text(m.LicenseShortName?.value), author = text(m.Artist?.value || m.Credit?.value);
  if (!FREE.test(license)) flags.push("license");
  if (!author && !/^(public domain|pd|cc0)/i.test(license)) flags.push("author");
  if (!/^image\/(jpeg|png|webp|tiff)$/.test(i.mime)) flags.push("filetype");
  const name = info.file.replace(/\.\w+$/, ""), cats = m.Categories?.value ?? "";
  for (const [k, re] of BAD) if (re.test(name) || re.test(cats.split("|").filter((c) => !/taken with|uploaded|files|images from|self-published|supported by|quality|valued|featured|wiki|license|media with|cc-/i.test(c)).join("|"))) flags.push(k);
  if (i.width * i.height < 1_000_000 || Math.min(i.width, i.height) < 700) flags.push("lowres");
  if (shape(i) > 2.4 || shape(i) < 0.5) flags.push("shape");
  return { file: info.file, flags, w: i.width, h: i.height, cats: cats.split("|").slice(0, 12), desc: text(m.ImageDescription?.value).slice(0, 300),
    photo: { thumbUrl: info[500].thumburl ?? info[500].url, largeUrl: i.thumburl ?? i.url, pageUrl: i.descriptionurl, author: author || "作者の記載なし", license, licenseUrl: m.LicenseUrl?.value || undefined } };
}
const COST = { missing: 1000, license: 1000, filetype: 200, map: 60, logo: 80, plaque: 50, old: 50, author: 15, lowres: 30, shape: 25 };
const SRC = { "jawiki-list": 30, wikidata: 26, "jawiki-article": 12, "enwiki-article": 14, "wikidata-other": 8 };
const score = (c) => c.sources.reduce((n, s) => n + SRC[s], 0) - c.flags.reduce((n, f) => n + COST[f], 0) + (c.w > 2000 ? 4 : 0);
const cand = await candidates();
const extra = Object.values(overrides).map((o) => o.photo).filter(Boolean);
const info = await imageInfo([...cand.values()].flatMap((m) => [...m.keys()]));
const extraInfo = await imageInfo(extra.filter((f) => !info.has(f)));
// 地域: 元データは1件に1つしかないので、登録国の地域をすべて持たせる。国の地域は、1か国だけで登録された遺産から決める
const REGION_OF = { MK: "Europe and North America", MD: "Europe and North America", GN: "Africa", ZM: "Africa", LS: "Africa", TG: "Africa" }; // 1か国だけの遺産がない国
for (const s of unesco) if (s.iso_codes?.length === 1) REGION_OF[s.iso_codes[0]] ??= s.region;
const regions = (s) => ((s.iso_codes?.length ?? 0) > 1 ? [...new Set(s.iso_codes.map((c) => REGION_OF[c]))].sort() : [s.region]);
const sites = [], review = [];
for (const s of unesco) {
  const o = overrides[s.id] ?? {}, it = items.get(s.id)[0], jw = jawiki.get(s.id), c = criteria(s), rep = LOCATIONS[s.id], loc = o.at ? { lat: o.at[0], lng: o.at[1] } : location(s) ?? rep; // at: 代表の位置を手で決めたもの
  const seen = new Map();
  for (const [f, sources] of cand.get(s.id)) {
    const x = inspect(f, info.get(f)), dup = seen.get(x.file);
    if (dup) dup.sources = [...new Set([...dup.sources, ...sources])]; else seen.set(x.file, { ...x, sources: [...sources] });
  }
  const list = [...seen.values()].map((x) => ({ ...x, score: score(x) })).sort((a, b) => b.score - a.score);
  const usable = list.filter((x) => !x.missing && !x.flags.includes("license"));
  let pick = usable.find((x) => x.file === notes.picks[s.id]) ?? usable[0], custom;
  if (o.photo === null) pick = undefined;
  else if (o.photo) { pick = list.find((x) => x.file === o.photo) ?? (custom = { ...inspect(o.photo, extraInfo.get(o.photo)), sources: ["本人"], score: 0 }); if (custom) list.unshift(custom); if (pick.missing || pick.flags.includes("license")) pick = undefined; }
  const reasons = pick ? pick.flags.filter((f) => f !== "missing") : ["none"];
  // 迷い: 1位の根拠が1つだけで、2位との差が小さい
  const close = !!pick && !o.photo && pick === usable[0] && !!usable[1] && pick.sources.length < 2 && pick.score - usable[1].score < 10;
  const looked = !!pick && notes.looked[s.id] === pick.file, concern = looked ? notes.concerns[s.id] : undefined;
  if (concern) reasons.push("look");
  if (looked && !/地図|衛星|版画/.test(concern ?? "")) { // 目で見て問題がなければ、ファイル名などからの推測は取り消す
    for (const f of ["map", "logo", "plaque", "old"]) if (reasons.includes(f)) reasons.splice(reasons.indexOf(f), 1);
  } else if (close) reasons.push("close");
  const nameJa = o.nameJa ?? jw?.names[0] ?? it.ja;
  const years = (s.secondary_dates ?? "").match(/\d{4}/g)?.map(Number) ?? [], year = Number(s.date_inscribed);
  const photo = pick && { ...pick.photo, w: pick.w, h: pick.h, fit: o.fit ?? autoFit(pick.w, pick.h), focus: o.focus };
  sites.push({ id: s.id, nameEn: s.name_en, nameJa: nameJa ?? s.name_en,
    nameJaSource: o.nameJa ? (o.nameJaSource ?? "textbook") : jw?.names[0] ? "wikipedia" : it.ja ? "wikidata" : null,
    countries: s.iso_codes ?? [], ...(s.iso_codes ? {} : { countryNote: s.states_names.join(", ") }),
    regions: regions(s), category: s.category.toLowerCase(), criteria: c.list, ...(c.add ? { criteriaAdded: { criterion: "vi", basis: c.basis } } : {}), yearInscribed: year,
    extensions: [...new Set(years.filter((y) => y !== year))].sort(), inDanger: String(s.danger) === "true",
    lat: loc?.lat ?? null, lng: loc?.lng ?? null, ...(rep && loc === rep ? { locationNote: { name: rep.name, basis: rep.basis, sources: rep.sources } } : {}), photos: photo ? [photo] : [],
    links: { unesco: `https://whc.unesco.org/en/list/${s.id}`, ...(it.jaArticle ? { wikipediaJa: `https://ja.wikipedia.org/wiki/${encodeURIComponent(it.jaArticle)}` } : {}) },
    eras: [], themes: [] });
  review.push({ id: s.id, viBasis: c.basis, reasons, concern, cleared: close && !reasons.length, picked: pick?.file ?? null, candidates: list.slice(0, 8) });
}
sites.sort((a, b) => a.id - b.id); review.sort((a, b) => a.id - b.id);
writeJson("data/sites.json", sites, 1); writeJson("data/build/review.json", review);
const NAME = { "unesco-text": "UNESCOの本文", wikidata: "Wikidata", jawiki: "日本語版Wikipediaの一覧" };
const row = (e) => { const s = sites.find((x) => x.id === e.id); return `| ${e.id} | [${s.nameJa}](${s.links.unesco}) | ${s.criteria.join("、")} | ${e.viBasis.map((b) => NAME[b]).join("、")} |`; };
const head = "| ID | 遺産（UNESCOのページ） | 登録基準 | (vi)がある出典 |\n|---|---|---|---|\n";
const added = review.filter((e) => e.viBasis.length >= 2), one = review.filter((e) => e.viBasis.length === 1);
const CHECKS = readJson("data/criteria-checks.json"), done = one.filter((e) => CHECKS[e.id]?.listed === false), single = one.filter((e) => !CHECKS[e.id]);
writeFileSync("docs/criteria-vi.md", `# 登録基準(vi)の補完\n\n\`npm run build:data\` が作る一覧。手で直さない。\n\nUNESCOの書き出しデータ（whc001）には(vi)が1件もないため、3つの出典のうち2つ以上に(vi)がある遺産に補った。データでは \`criteriaAdded\` に印と根拠を残し、アプリでは「補完」と表示する。\n\n## 確認が必要: 1つの出典にしかなく、加えなかった遺産（${single.length}件）\n\n${single.length ? head + single.map(row).join("\n") : "なし"}\n\n## 確認済み: UNESCOのページに(vi)がなく、加えないのが正しい遺産（${done.length}件）\n\n本人がUNESCOのページで確認した（${done.map((e) => CHECKS[e.id].date)[0]}）。記録は \`data/criteria-checks.json\`。\n\n${head}${done.map(row).join("\n")}\n\n## 補った遺産（${added.length}件）\n\n${head}${added.map(row).join("\n")}\n`);
const n = {}; for (const r of review) for (const x of r.reasons) n[x] = (n[x] ?? 0) + 1;
console.log({ sites: sites.length, flagged: review.filter((r) => r.reasons.length).length, reasons: n, contain: sites.filter((s) => s.photos[0]?.fit === "contain").length });
