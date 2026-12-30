// 選ばれた写真の縮小版を手元に保存する（目視の確認用。Git管理外）。
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { readJson, UA } from "./lib.mjs";
const DIR = "data/raw/wikimedia/thumbs"; mkdirSync(DIR, { recursive: true });
export const thumbPath = (file) => `${DIR}/${createHash("sha1").update(file).digest("hex").slice(0, 16)}`;
const review = readJson("data/build/review.json");
const todo = [...new Map(review.flatMap((r) => r.candidates.filter((c) => c.file === r.picked)).map((c) => [c.file, c.photo.thumbUrl]))].filter(([f]) => !existsSync(thumbPath(f)));
let ok = 0; const bad = [];
async function worker() {
  for (let t; (t = todo.pop());) {
    for (let k = 1; k <= 4; k++) {
      const res = await fetch(t[1], { headers: { "User-Agent": UA } });
      if (res.ok) { writeFileSync(thumbPath(t[0]), Buffer.from(await res.arrayBuffer())); ok++; break; }
      if (k === 4) bad.push([t[0], res.status]);
      await new Promise((r) => setTimeout(r, (Number(res.headers.get("retry-after")) || 5 * k) * 1000));
    }
    await new Promise((r) => setTimeout(r, 150));
  }
}
if (import.meta.filename === process.argv[1]) {
  await Promise.all([worker(), worker()]);
  console.log({ ok, bad });
}
