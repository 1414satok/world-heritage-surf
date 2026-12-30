import { setWorkerUrl, type StyleSpecification } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { CATEGORY_COLOR, CATEGORY_SHAPE } from "./icons";
import type { Category } from "./data";

setWorkerUrl(workerUrl);
// 地名は日本語、英語、ラテン文字、現地の表記の順に選ぶ
const JA = ["coalesce", ["get", "name:ja"], ["get", "name_en"], ["get", "name:latin"], ["get", "name"]];
const cache = new Map<string, Promise<StyleSpecification>>();
/** OpenFreeMapの見た目を読み、地名を日本語優先に変える。 */
export function loadStyle(dark: boolean): Promise<StyleSpecification> {
  const url = `https://tiles.openfreemap.org/styles/${dark ? "dark" : "positron"}`;
  if (!cache.has(url)) cache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then((s: StyleSpecification) => {
    for (const l of s.layers) if (l.type === "symbol" && JSON.stringify(l.layout?.["text-field"] ?? "").includes('"name')) l.layout = { ...l.layout, "text-field": JA as never };
    if (dark) for (const l of s.layers) if (l.type === "symbol") l.paint = { ...l.paint, "text-color": "#c3d0d5", "text-halo-color": "#0c0f10", "text-halo-width": 1.2 };
    return s;
  }).catch((e) => { cache.delete(url); throw e; }));
  return cache.get(url)!;
}
export function pinImage(k: Category): ImageData {
  const n = 52, c = document.createElement("canvas"); c.width = c.height = n;
  const x = c.getContext("2d")!; x.scale(n / 28, n / 28); x.translate(2, 2);
  const p = new Path2D(CATEGORY_SHAPE[k]); x.lineJoin = "round"; x.strokeStyle = "#fff"; x.lineWidth = 4; x.stroke(p); x.fillStyle = CATEGORY_COLOR[k]; x.fill(p);
  return x.getImageData(0, 0, n, n);
}
export const FONT = "'Hiragino Sans', system-ui, sans-serif";
export const isDark = () => matchMedia("(prefers-color-scheme: dark)").matches;
