// 見本用のデータを作る。解説の文は UNESCO の概要と日本語版 Wikipedia を読んで書いた仮のもの。
import { readFileSync, writeFileSync } from "node:fs";
const read = (f) => JSON.parse(readFileSync(f, "utf8"));
const unesco = new Map(read("data/raw/whc001.json").map((s) => [Number(s.id_no), s]));
const wm = "data/raw/wikimedia/samples-";
const labels = new Map(read(wm + "wikidata.json").results.bindings
  .filter((b) => /[\u3040-\u30ff\u4e00-\u9fff]/.test(b.itemLabel.value))
  .map((b) => [Number(b.id.value), b.itemLabel.value]));
const pages = new Map(read(wm + "commons-1280.json").query.pages.map((p) => [p.title, p.imageinfo[0]]));
const text = (h = "") => h.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const country = new Intl.DisplayNames("ja", { type: "region" });

const picks = [
  { id: 326, file: "The Treasury, Petra, Jordan5.jpg", hue: 18, focus: "50% 60%",
    hook: "岩の裂け目を抜けると、崖に彫られた巨大な正面が現れる。", tags: ["岩を彫る", "交易路", "水を操る"] },
  { id: 98, file: "Plitvice Lakes National Park (2).jpg", hue: 185, focus: "42% 50%",
    hook: "湖をせき止めているのは、コケと石灰がつくったダム。", tags: ["カルスト", "湖と滝"] },
  { id: 661, file: "Himeji castle in may 2015.jpg", hue: 225, focus: "33% 50%",
    hook: "明治の競売で、23円50銭で落札された城。", tags: ["城", "木造建築"] },
  { id: 80, file: "2017-04 Mont Saint-Michel 06.jpg", hue: 75, focus: "38% 50%",
    hook: "修道院は革命のあと、1863年まで監獄だった。", tags: ["ゴシック", "修道院", "巡礼"] },
  { id: 688, file: "Kinkakuji 2004-09-21.jpg", hue: 135, focus: "50% 50%",
    hook: "17か所のうち、寺社でないのは二条城だけ。", tags: ["木造建築", "庭園", "古都"] },
  { id: 357, file: "Vallegoreme2.jpg", hue: 40, focus: "50% 50%",
    nameJa: "ギョレメ国立公園とカッパドキアの岩窟群", hook: "", tags: ["岩を彫る"] },
];
writeFileSync("mock/samples.json", JSON.stringify(picks.map(({ file, ...p }) => {
  const s = unesco.get(p.id), i = pages.get("File:" + file), m = i.extmetadata;
  return { ...p, nameJa: p.nameJa ?? labels.get(p.id), nameEn: s.name_en,
    countries: s.iso_codes.map((c) => country.of(c)), year: Number(s.date_inscribed),
    category: s.category, criteria: s.criteria_txt,
    photo: { url: i.thumburl, w: i.width, h: i.height, page: i.descriptionurl, author: text(m.Artist?.value),
      license: m.LicenseShortName?.value, licenseUrl: m.LicenseUrl?.value } };
}), null, 2) + "\n");
