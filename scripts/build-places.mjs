// 構成資産を、端から端まで50km以内のまとまりにし、地図の地点を data/places.json に作る。
// 出典: UNESCO whc001 の components_list。868 は Wikidata、1567 はフランス語版Wikipediaの一覧で補う。
import { readJson, writeJson, WM } from "./lib.mjs";

const RAD = Math.PI / 180, LIMIT = 50, MAX_PLACES = 30, STEPS = [50, 75, 100, 150, 200, 300, 500, 800, 1200, 2000, 4000];
export const km = (a, b) => { const x = Math.sin(((b.lat - a.lat) * RAD) / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(((b.lng - a.lng) * RAD) / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(x))); };
export const span = (c) => { let m = 0; for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) m = Math.max(m, km(c[i], c[j])); return m; };
/** 完全連結法: 最も離れた2点の距離が limit 以下になるまとまりだけを合わせる。 */
function cluster(pts, limit) {
  const n = pts.length, g = pts.map((p) => [p]), d = pts.map((a) => pts.map((b) => km(a, b))), alive = new Set(pts.keys());
  const near = pts.map((_, i) => { let b = -1; for (let j = 0; j < n; j++) if (j !== i && (b < 0 || d[i][j] < d[i][b])) b = j; return b; });
  while (alive.size > 1) {
    let i = -1; for (const k of alive) if (near[k] >= 0 && (i < 0 || d[k][near[k]] < d[i][near[i]])) i = k;
    const j = near[i]; if (i < 0 || j < 0 || d[i][j] > limit) break;
    g[i].push(...g[j]); alive.delete(j);
    for (const k of alive) if (k !== i) d[i][k] = d[k][i] = Math.max(d[i][k], d[j][k]);
    for (const k of alive) if (k === i || near[k] === i || near[k] === j) { let b = -1; for (const m of alive) if (m !== k && (b < 0 || d[k][m] < d[k][b])) b = m; near[k] = b; }
  }
  return [...alive].map((i) => g[i]);
}
const medoid = (c) => { const m = { lat: c.reduce((s, p) => s + p.lat, 0) / c.length, lng: c.reduce((s, p) => s + p.lng, 0) / c.length }; return c.reduce((a, b) => (km(b, m) < km(a, m) ? b : a)); };

// 構成資産の一覧
const comps = new Map(readJson("data/raw/whc001.json").map((s) => {
  const l = typeof s.components_list === "string" ? JSON.parse(s.components_list) : s.components_list ?? [];
  return [Number(s.id_no), l.map((c) => ({ ref: String(c.ref ?? "").trim(), name: (c.name ?? "").trim(), lat: Number(c.latitude), lng: Number(c.longitude) })).filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lng))];
}));
const source = {}, wd = readJson(`${WM}/wikidata-items.json`).results.bindings, compJa = new Map();
const key = (ref) => ref.replace(/^(\d+)(?:bis|ter|quater|quinquies|rev)*/i, "$1").toLowerCase();
for (const b of wd) if (b.id.value.includes("-") && b.ja) compJa.set(key(b.id.value), b.ja.value);
if (!comps.get(868).length) {
  const m = new Map();
  for (const b of wd) { const p = /^Point\((\S+) (\S+)\)$/.exec(b.coord?.value ?? ""); if (/^868\D*-\d/.test(b.id.value) && p) m.set(key(b.id.value), { ref: b.id.value, name: b.ja?.value ?? b.en?.value ?? "", lat: +p[2], lng: +p[1] }); }
  comps.set(868, [...m.values()]); source[868] = "Wikidata（P757とP625）";
}
if (!comps.get(1567).length) {
  const t = readJson(`${WM}/wiki-1567-fr.json`).query.pages[0].revisions[0].slots.main.content, dms = (d, m, s, h) => (+d + +m / 60 + +s / 3600) * (/[SWO]/.test(h) ? -1 : 1);
  comps.set(1567, t.split(/\n\|-/).flatMap((r) => { const c = /\{\{coord\|(\d+)\|(\d+)\|([\d.]+)\|([NS])\|(\d+)\|(\d+)\|([\d.]+)\|([EWO])/i.exec(r), n = /^\s*\|\s*([A-Z]{2}\d+)/.exec(r);
    const l = [...r.matchAll(/\[\[(?!File|Fichier)(?:[^\]|]*\|)?([^\]|]+)\]\]/g)].map((x) => x[1]); return c ? [{ ref: "1567-" + (n?.[1] ?? "?"), name: l[1] ?? l[0] ?? "", lat: dms(c[1], c[2], c[3], c[4]), lng: dms(c[5], c[6], c[7], c[8]) }] : []; }));
  source[1567] = "フランス語版Wikipedia「Sites funéraires et mémoriels de la Première Guerre mondiale (Front Ouest)」";
}

// 地名（Natural Earth、パブリックドメイン）
const NE = "data/raw/naturalearth/";
const towns = readJson(NE + "ne_10m_populated_places.geojson").features.map((f) => ({ name: f.properties.NAME_JA, pop: f.properties.POP_MAX, lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] })).filter((t) => t.name);
const states = readJson(NE + "ne_10m_admin_1_states_provinces.geojson").features.filter((f) => f.geometry && f.properties.name_ja).map((f) => {
  let a = [180, 90, -180, -90]; const w = (c) => (typeof c[0] === "number" ? (a = [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[2], c[0]), Math.max(a[3], c[1])]) : c.forEach(w)); w(f.geometry.coordinates); return { f, a, name: f.properties.name_ja }; });
const inRing = (r, x, y) => { let k = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) k = !k; return k; };
const stateOf = (p) => states.find(({ f, a }) => p.lng >= a[0] && p.lng <= a[2] && p.lat >= a[1] && p.lat <= a[3] && (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates).some((g) => inRing(g[0], p.lng, p.lat) && !g.slice(1).some((h) => inRing(h, p.lng, p.lat))))?.name;
function townOf(p, r, not) { let b; for (const t of towns) { if (Math.abs(t.lat - p.lat) > 0.5 || Math.abs(t.lng - p.lng) > 1) continue; const d = km(t, p); if (d <= r && !(not ?? "").includes(t.name) && (!b || t.pop / (d + 8) > b.s)) b = { ...t, s: t.pop / (d + 8) }; } return b?.name; }
function label(c, m) {
  if (c.length === 1 && compJa.has(key(c[0].ref))) return [compJa.get(key(c[0].ref)), "資産名"];
  const t = townOf(m, 25); if (t) return [t + "周辺", "地名"];
  const s = stateOf(m); if (s) return [s, "地名"];
  return [c.length === 1 ? c[0].name : medoid(c).name, "英語名"];
}

const over = readJson("data/place-overrides.json"), out = {};
for (const [id, raw] of [...comps].sort((a, b) => a[0] - b[0])) {
  // fix: 元データの座標の誤りを直す。skip: 直す値が確かでないので使わない。add: 元データにない資産を足す
  const o = over[id] ?? {}, same0 = (c, r) => key(c.ref) === key(r);
  for (const r of [...Object.keys(o.fix ?? {}), ...Object.keys(o.skip ?? {})]) if (!raw.some((c) => same0(c, r))) throw new Error(`${id}: ${r} がない`);
  const list = [...raw.filter((c) => !Object.keys(o.skip ?? {}).some((r) => same0(c, r))).map((c) => { const f = Object.entries(o.fix ?? {}).find(([r]) => same0(c, r))?.[1]; return f ? { ...c, lat: f[0], lng: f[1] } : c; }), ...(o.add ?? [])];
  if (list.length < 2) continue;
  let limit = o.maxKm ?? LIMIT, groups;
  if (o.groups) {
    const left = new Set(list); limit = o.maxKm ?? null;
    groups = o.groups.map((g) => { const c = [...left].filter((x) => g.rest || g.refs.some((r) => new RegExp(r).test(x.ref) || new RegExp(r).test(x.name))); c.forEach((x) => left.delete(x)); return Object.assign(c, { label: g.name }); });
    if (left.size || groups.some((g) => !g.length)) throw new Error(`${id}: 個別の指定が合わない（残り ${[...left].map((x) => x.ref + " " + x.name)}）`);
  } else {
    groups = cluster(list, limit);
    for (const s of STEPS) { if (groups.length <= MAX_PLACES || o.maxKm) break; if (s > limit) { limit = s; groups = cluster(list, limit); } }
  }
  if (groups.length < 2) continue;
  const named = (c) => Object.entries(o.names ?? {}).find(([k]) => c.some((x) => x.name.includes(k)))?.[1];
  const places = groups.map((c) => { const m = medoid(c), hand = c.label ?? named(c), [name, kind] = hand ? [hand, "指定"] : label(c, m); return { name, kind, lat: +m.lat.toFixed(5), lng: +m.lng.toFixed(5), n: c.length, km: Math.round(span(c)), parts: c.map((x) => x.name) }; });
  // 同じ名前が重なったら、州や近くの町を添えて区別する。それでも重なるものは方角、番号の順で区別する
  const same = () => { const m = new Map(); for (const p of places) m.set(p.name, [...(m.get(p.name) ?? []), p]); return [...m.values()].filter((g) => g.length > 1); };
  const add = (f) => { for (const g of same()) { const n = g.map((p) => (p.base ?? p.name)), x = g.map(f); g.forEach((p, i) => { if (x[i] && x[i] !== n[i] && x.filter((y) => y === x[i]).length === 1) { p.base = n[i]; p.name = `${n[i].replace(/周辺$/, "")}（${x[i]}）`; } }); } };
  add((p) => { const s = stateOf(p); return s && !p.name.startsWith(s) ? s : undefined; });
  add((p) => { const t = townOf(p, 25, p.name) ?? townOf(p, 60, p.name) ?? townOf(p, 110, p.name); return t && t + "寄り"; });
  for (const g of same()) { const c = { lat: g.reduce((s, p) => s + p.lat, 0) / g.length, lng: g.reduce((s, p) => s + p.lng, 0) / g.length };
    const dir = g.map((p) => ["東", "北東", "北", "北西", "西", "南西", "南", "南東"][(Math.round(Math.atan2(p.lat - c.lat, (p.lng - c.lng) * Math.cos(c.lat * RAD)) / (Math.PI / 4)) + 8) % 8]);
    g.forEach((p, i) => { p.name += dir.filter((d) => d === dir[i]).length === 1 ? `（${dir[i]}側）` : `（${dir[i]}側${dir.slice(0, i + 1).filter((d) => d === dir[i]).length}）`; }); }
  for (const p of places) delete p.base;
  // rename: 自動で付いた名前を直す。[名前, 資産名の一部] なら、ピンもその資産の位置に置く
  for (const [from, to] of Object.entries(o.rename ?? {})) {
    const i = places.findIndex((p) => p.name === from), [name, at] = [to].flat();
    if (i < 0) throw new Error(`${id}: 「${from}」という地点がない（${places.map((p) => p.name)}）`);
    const c = at ? groups[i].find((x) => x.name.includes(at)) : undefined; if (at && !c) throw new Error(`${id}: ${from} に ${at} がない`);
    Object.assign(places[i], { renamed: name }, c ? { lat: +c.lat.toFixed(5), lng: +c.lng.toFixed(5) } : {});
  }
  for (const p of places) if (p.renamed) { p.name = p.renamed; p.kind = "指定"; delete p.renamed; }
  places.sort((a, b) => b.n - a.n || b.lat - a.lat);
  out[id] = { limit, ...(source[id] ? { source: source[id] } : {}), places };
}
writeJson("data/places.json", out);
const v = Object.values(out);
console.log({ sites: v.length, places: v.reduce((n, x) => n + x.places.length, 0), widened: v.filter((x) => x.limit > LIMIT).length, kinds: v.flatMap((x) => x.places).reduce((m, p) => ({ ...m, [p.kind]: (m[p.kind] ?? 0) + 1 }), {}) });
