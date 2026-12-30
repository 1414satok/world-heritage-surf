// 「今日」の予定 data/today.json を作る。解説が増えたら npm run build:today で組み直す。
// 過去と、今日から7日先までは変えない。その先は地域が偏らないように散らし、まだ出ていない遺産を先に出し、全部出たら次の周に入る。
import { existsSync, readdirSync } from "node:fs";
import { random, spread } from "../src/order.ts";
import { readJson, writeJson } from "./lib.mjs";
const START = "2026-12-24", KEEP = 7, AHEAD = 400;
const day = (d) => Date.parse(d + "T00:00:00Z") / 864e5;
const today = process.argv[2] ?? new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });
const old = existsSync("data/today.json") ? readJson("data/today.json") : { start: START, ids: [], order: [] };
const tags = readJson("data/tags.json");
const ids = readdirSync("data/content").filter((f) => f.endsWith(".json") && readJson(`data/content/${f}`).checked).map((f) => parseInt(f)).sort((a, b) => a - b);
const items = new Map(readJson("data/sites.json").filter((s) => ids.includes(s.id)).map((s) => [s.id, { id: s.id, c: s.countries, k: s.category, r: s.regions, cr: s.criteria, tg: tags.flatMap((t, i) => (t.sites.includes(s.id) ? [i] : [])) }]));
if (items.size !== ids.length) throw new Error("解説のIDが遺産の一覧にない");
const now = day(today) - day(old.start);
if (String(old.ids) === String(ids) && old.order.length - now > 120) console.log(`変更なし（${today} の時点で、あと${old.order.length - now}日分）`);
else {
  const order = old.order.slice(0, now + 1 + KEEP);
  // 今の周で、もう出たもの
  let used = new Set(); for (const i of order) { if (used.has(i)) used = new Set(); used.add(i); }
  // 地域が偏らないよう、地域ごとに均等な間隔で並べる。日本は数が多いので別に数える
  const area = (x) => (String(x.c) === "JP" ? "JP" : x.r[0]);
  const even = (list) => {
    const groups = {}; for (const x of spread(list, rand, before())) (groups[area(x)] ??= []).push(x);
    const slots = Object.entries(groups).flatMap(([g, l]) => { const shift = rand(); return l.map((x, i) => ({ g, at: (i + 0.25 + shift / 2) / l.length })); }).sort((a, b) => a.at - b.at);
    return slots.map((s) => groups[s.g].shift());
  };
  const rand = random(order.length * 7919 + ids.length), before = () => order.slice(-10).map((i) => items.get(i)).filter(Boolean);
  while (order.length < now + AHEAD) {
    let rest = ids.filter((i) => !used.has(i));
    if (!rest.length) { used = new Set(); rest = ids; }
    // 周の変わり目で同じ遺産がすぐに出ないよう、前の周の終わりの3分の1は後ろに回す
    const late = new Set(rest.length === ids.length ? order.slice(-Math.floor(ids.length / 3)) : []);
    for (const part of [rest.filter((i) => !late.has(i)), rest.filter((i) => late.has(i))]) for (const x of even(part.map((i) => items.get(i)))) { order.push(x.id); used.add(x.id); }
  }
  writeJson("data/today.json", { start: old.start, ids, order });
  console.log(`解説${ids.length}件、${old.start} から${order.length}日分。変えていないのは最初の${Math.min(old.order.length, now + 1 + KEEP)}日分`);
}
