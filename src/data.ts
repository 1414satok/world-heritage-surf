import type { Fit } from "./photoFit";

export type Category = "cultural" | "natural" | "mixed";
export type Site = {
  id: number; ja: string; yo?: string; en: string; c: string[]; cn?: string; r: string[]; k: Category; cr: string[]; y: number; d?: 1;
  lat: number | null; lng: number | null; tg?: number[]; h?: string; t?: string; f?: Fit; o?: string; key: string;
};
export type Photo = { thumbUrl: string; largeUrl: string; pageUrl: string; author: string; license: string; licenseUrl?: string; fit: Fit; focus?: string };
export type Detail = {
  extensions: number[]; criteriaAdded?: { criterion: string; basis: string[] }; locationNote?: { name: string; basis: string; sources: string[] };
  photos: Photo[]; links: { unesco: string; wikipediaJa?: string };
  content?: { hook: string; summary: string; whyListed: string; keyFacts: string[]; related: { id: number; reason: string }[]; sources: string[]; checked: boolean };
};
export type Data = { sites: Site[]; byId: Map<number, Site>; countries: Record<string, [string, string]>; tags: [string, string][]; today: { start: string; order: number[] } };

const BASE = import.meta.env.BASE_URL + "data/";
const get = async (f: string) => { const r = await fetch(BASE + f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); };

/** 検索用: ひらがなとカタカナ、ヴとブ、記号、濁点以外のアクセントの違いをなくす。 */
export function normalize(s: string) {
  return s.normalize("NFKC").toLowerCase()
    .replace(/[\u3041-\u3096]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))
    .replace(/ヴァ/g, "バ").replace(/ヴィ/g, "ビ").replace(/ヴェ/g, "ベ").replace(/ヴォ/g, "ボ").replace(/ヴ/g, "ブ")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC")
    .replace(/[\s・･＝=\-‐–—ー、,.’'"「」()（）:：/／]/g, "");
}
export async function loadData(): Promise<Data> {
  const { countries, sites, tags, today } = await get("index.json") as { countries: Data["countries"]; sites: Site[]; tags: Data["tags"]; today: Data["today"] };
  for (const s of sites) s.key = normalize([s.ja, s.yo ?? "", s.en, s.cn ?? "", ...s.c.flatMap((c) => countries[c]), ...(s.tg ?? []).map((t) => tags[t][1])].join("|"));
  return { sites, countries, tags, today, byId: new Map(sites.map((s) => [s.id, s])) };
}
const parts = new Map<number, Promise<Record<string, Detail>>>();
export function loadDetail(id: number): Promise<Detail> {
  const n = id % 16;
  if (!parts.has(n)) parts.set(n, get(`detail-${n}.json`).catch((e) => { parts.delete(n); throw e; }));
  return parts.get(n)!.then((p) => p[id]);
}

export const CATEGORY: Record<Category, string> = { cultural: "文化遺産", natural: "自然遺産", mixed: "複合遺産" };
export const REGION: Record<string, string> = {
  "Asia and the Pacific": "アジア・太平洋", "Europe and North America": "ヨーロッパ・北米", "Arab States": "アラブ諸国",
  Africa: "アフリカ", "Latin America and the Caribbean": "中南米・カリブ海",
};
export const CRITERIA: Record<string, string> = {
  i: "人類の創造的な才能を示す傑作であること。",
  ii: "建築や技術、都市計画、景観設計などの発展に影響した、価値観の交流を示すこと。",
  iii: "今も続く、またはすでに消えた文化的伝統や文明の証拠であること。",
  iv: "歴史の重要な段階を物語る、建築物や技術の集まり、景観の優れた見本であること。",
  v: "ある文化を代表する伝統的な集落や、土地や海の利用の優れた見本であること。",
  vi: "顕著で普遍的な意義をもつ出来事、伝統、思想、信仰、芸術作品と結びついていること。",
  vii: "ひときわ優れた自然現象や、類いまれな自然の美しさをもつこと。",
  viii: "生命の歴史や地形の成り立ちなど、地球の歴史の主要な段階を示すこと。",
  ix: "生態系や動植物の群集が、進化し発展していく過程を示すこと。",
  x: "絶滅のおそれがある種などを守るために、最も重要な自然の生息地であること。",
};
export const BASIS: Record<string, string> = { "unesco-text": "UNESCOの本文", wikidata: "Wikidata", jawiki: "日本語版Wikipediaの一覧" };
export const place = (s: Site, d: Data) => s.cn ?? s.c.map((c) => d.countries[c][0]).join("、");
