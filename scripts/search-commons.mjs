// Commonsで写真を探す: node scripts/search-commons.mjs "検索語" "Category:カテゴリ名" ...
import { createHash } from "node:crypto";
import { mkdirSync, existsSync, writeFileSync } from "node:fs";
import { cached, UA } from "./lib.mjs";
import { thumbPath } from "./fetch-thumbs.mjs";
const text = (h = "") => h.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
export async function search(q) {
  const r = await cached("search/" + createHash("sha1").update(q).digest("hex").slice(0, 12), "https://commons.wikimedia.org/w/api.php",
    { action: "query", format: "json", formatversion: "2", ...(q.startsWith("Category:") ? { generator: "categorymembers", gcmtitle: q, gcmtype: "file", gcmlimit: "24" }
      : { generator: "search", gsrsearch: q + " filetype:bitmap fileres:>1000", gsrnamespace: "6", gsrlimit: "12" }), prop: "imageinfo", iiprop: "url|size|extmetadata", iiurlwidth: "500" });
  return (r.query?.pages ?? []).filter((p) => p.imageinfo).sort((a, b) => (a.index ?? 0) - (b.index ?? 0)).map((p) => { const i = p.imageinfo[0], m = i.extmetadata;
    return { file: p.title.slice(5), w: i.width, h: i.height, author: text(m.Artist?.value), license: m.LicenseShortName?.value, thumb: i.thumburl ?? i.url }; });
}
if (import.meta.filename === process.argv[1]) {
  mkdirSync("data/raw/wikimedia/thumbs", { recursive: true });
  for (const q of process.argv.slice(2)) {
    console.log("## " + q);
    const list = await search(q);
    await Promise.all([0, 1, 2].map(async (k) => { for (let i = k; i < list.length; i += 3) { const p = thumbPath(list[i].file);
      if (!existsSync(p)) { const x = await fetch(list[i].thumb, { headers: { "User-Agent": UA } }); if (x.ok) writeFileSync(p, Buffer.from(await x.arrayBuffer())); } } }));
    list.forEach((c, n) => console.log(n, c.file, `${c.w}x${c.h}`, c.author.slice(0, 30), c.license));
  }
}
