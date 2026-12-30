// 解説の形式を調べる: 字数、段落、必須項目、登録基準との一致、つながりの指す先。
import { readdirSync, existsSync } from "node:fs";
import { readJson } from "./lib.mjs";
const sites = new Map(readJson("data/sites.json").map((s) => [s.id, s])), errors = [], rows = [];
const len = (s) => [...s.replace(/\s/g, "")].length;
for (const f of existsSync("data/content") ? readdirSync("data/content").sort((a, b) => parseInt(a) - parseInt(b)) : []) {
  const id = parseInt(f), s = sites.get(id), c = readJson("data/content/" + f), e = (m) => errors.push(`${id} ${s?.nameJa ?? ""}: ${m}`);
  if (!s) { e("遺産がない"); continue; }
  const p = c.summary.split(/\n\n+/), n = len(c.summary);
  if (n < 320 || n > 400) e(`summaryが${n}字（320〜400字）`);
  if (p.length < 2 || p.length > 3) e(`summaryが${p.length}段落（2〜3段落）`);
  if (len(c.hook) > 40) e(`hookが${len(c.hook)}字（40字以内）`);
  if (len(c.whyListed) < 100 || len(c.whyListed) > 180) e(`whyListedが${len(c.whyListed)}字（150字前後）`);
  if (c.keyFacts.length < 3 || c.keyFacts.length > 5) e("keyFactsは3〜5個");
  if (c.related.length < 2 || c.related.length > 4) e("relatedは2〜4件");
  for (const r of c.related) if (!sites.has(r.id) || r.id === id || !r.reason) e(`relatedが不正: ${r.id}`);
  if (!c.sources.length || typeof c.checked !== "boolean") e("sourcesかcheckedがない");
  const said = new Set([...(c.whyListed + c.keyFacts.join()).matchAll(/\(([ivx]+)\)/g)].map((m) => m[1]));
  if (![...said].every((x) => s.criteria.includes(x)) || !s.criteria.every((x) => c.whyListed.includes(`(${x})`))) e(`登録基準が合わない: ${s.criteria}`);
  if (/(です|ます|ました|ません)[。、]/.test(JSON.stringify(c))) e("ですます調がある");
  rows.push(`${id} ${s.nameJa.slice(0, 14)} 一言${len(c.hook)} 本文${n}字(${p.map(len)}) 価値${len(c.whyListed)} 確認${c.checked ? "済" : "前"}`);
}
// 文章の癖の点検: 「見どころは」の割合、同じ書き出しと結び
const all = readdirSync("data/content").map((f) => ({ id: parseInt(f), c: readJson("data/content/" + f) }));
const group = (f) => Object.entries(all.reduce((m, x) => { (m[f(x.c)] ??= []).push(x.id); return m; }, {})).filter(([, v]) => v.length > 1).map(([k, v]) => `${k}=${v.length}`).join("、") || "なし";
const midokoro = all.filter((x) => /(^|\n|。)見どころは/.test(x.c.summary)).length;
if (midokoro > all.length / 3) errors.push(`「見どころは」が${midokoro}/${all.length}件（3分の1まで）`);
const stock = all.filter((x) => /(遺産である|価値がある|遺産だ)。$/.test(x.c.summary)).map((x) => x.id);
const target = readJson("data/candidates.json").sites, done = new Set(all.filter((x) => x.c.checked).map((x) => x.id));
rows.push(`\n癖: 「見どころは」${midokoro}/${all.length}件、「〜遺産である」などの結び ${stock.length}件 [${stock}]`, `同じ書き出し（6字）: ${group((c) => c.summary.slice(0, 6))}`, `同じ結び（5字）: ${group((c) => c.summary.trim().slice(-6, -1))}`,
  `候補${target.length}件のうち照合済み ${target.filter((i) => done.has(i)).length}件、次: ${target.filter((i) => !done.has(i)).slice(0, 20).join(" ")}`);
console.log(rows.join("\n") + `\n解説 ${rows.length}件、誤り ${errors.length}件${errors.length ? "\n" + errors.join("\n") : ""}`);
process.exitCode = errors.length ? 1 : 0;
