// 日本語版Wikipediaの地域別「世界遺産の一覧」を取得する（日本語名の照合用）。
import { cached } from "./lib.mjs";
const pages = ["アジア", "ヨーロッパ", "アフリカ", "北アメリカ・中央アメリカ", "南アメリカ", "オセアニア", "危機遺産リスト"];
for (const p of pages) {
  const r = await cached("jawiki-list-" + p.replace("・", "_"), "https://ja.wikipedia.org/w/api.php",
    { action: "query", format: "json", formatversion: "2", prop: "revisions", rvprop: "content|timestamp", rvslots: "main", titles: `世界遺産の一覧 (${p})`, redirects: "1" });
  console.log(p, r.query.pages[0].revisions?.[0].timestamp, r.query.pages[0].revisions?.[0].slots.main.content.length);
}
