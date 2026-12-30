import { execFile } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const FILE = "data/overrides.json";
const read = (f: string) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {});

/** 開発中だけ: 写真の確認ページから data/overrides.json に保存し、データを作り直す。 */
const reviewApi = (): Plugin => ({
  name: "review-api", apply: "serve",
  configureServer(server) {
    server.watcher.unwatch(["data/**"]);
    let queue = Promise.resolve();
    server.middlewares.use("/__review", (req, res) => {
      const send = (code: number, body: unknown) => { res.statusCode = code; res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(body)); };
      const state = () => ({ sites: read("data/sites.json"), review: read("data/build/review.json"), overrides: read(FILE) });
      if (req.method === "GET") return send(200, state());
      // 他のサイトからの書き込みを受け付けない
      if (req.method !== "POST" || !req.headers["content-type"]?.startsWith("application/json") || (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)) return send(403, { error: "拒否しました" });
      let body = "";
      req.on("data", (c) => (body += c));
      req.on("end", () => {
        queue = queue.then(() => new Promise<void>((done) => {
          const before = existsSync(FILE) ? readFileSync(FILE, "utf8") : "{}\n";
          const { id, value } = JSON.parse(body), all = JSON.parse(before);
          if (!Number.isInteger(id)) { send(400, { error: "IDが不正です" }); return done(); }
          if (value && Object.keys(value).length) all[id] = value; else delete all[id];
          writeFileSync(FILE, JSON.stringify(all, null, 2) + "\n");
          execFile(process.execPath, ["scripts/build-data.mjs"], (e, _out, stderr) => {
            const now = state(), entry = now.review.find((r: { id: number }) => r.id === id);
            if (e || (value?.photo && entry?.picked !== value.photo)) {
              writeFileSync(FILE, before);
              execFile(process.execPath, ["scripts/build-data.mjs"], () => { send(422, { error: e ? stderr.slice(-300) : "その写真は使えません。ファイル名かライセンスを確かめてください。" }); done(); });
            } else { send(200, { site: now.sites.find((s: { id: number }) => s.id === id), entry, override: now.overrides[id] }); done(); }
          });
        })).catch((e) => { if (!res.writableEnded) send(500, { error: String(e) }); });
      });
    });
  },
});

// GitHub Pages は /world-heritage-surf/ の下で配信する
export default defineConfig({ base: "/world-heritage-surf/", plugins: [react(), reviewApi()], worker: { format: "es" }, build: { chunkSizeWarningLimit: 1100 } });
