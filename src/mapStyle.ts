import { setWorkerUrl, type LayerSpecification, type StyleSpecification } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { CATEGORY_COLOR, CATEGORY_SHAPE } from "./icons";
import type { Category } from "./data";

setWorkerUrl(workerUrl);
// 地名は日本語、英語、ラテン文字、現地の表記の順に選ぶ
const JA = ["coalesce", ["get", "name:ja"], ["get", "name_en"], ["get", "name:latin"], ["get", "name"]];
const URL_ = "https://tiles.openfreemap.org/styles/positron";

let ctx: CanvasRenderingContext2D | null = null;
/** 式の中の色も含めて、色だけを暗くする。 */
function dim(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(dim);
  if (typeof v !== "string" || !CSS.supports("color", v)) return v;
  ctx ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  ctx.canvas.width = ctx.canvas.height = 1; ctx.fillStyle = v;
  const s = ctx.fillStyle as string, m = s.startsWith("#") ? [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) : s.match(/[\d.]+/g)!.map(Number);
  return `rgba(${m.slice(0, 3).map((c) => Math.round(c * 0.8)).join(",")},${m[3] ?? 1})`;
}
/** 暗い表示: 明るい地図を少し暗くし、海と陸の差、国境、地名を強める。 */
function darken(l: LayerSpecification): LayerSpecification {
  const p = { ...l.paint } as Record<string, unknown>;
  if (l.type === "symbol") {
    const water = l.id.startsWith("water");
    if (p["text-color"]) Object.assign(p, { "text-color": water ? "#16324f" : "#0b0f11", "text-halo-color": water ? "#8fabb8" : "#dde1de", "text-halo-width": 1.6, "text-halo-blur": 0 });
  } else {
    for (const k of Object.keys(p)) if (k.endsWith("color")) p[k] = dim(p[k]);
    if (l.id === "water") p["fill-color"] = "#7895a3";
    if (l.id === "waterway") p["line-color"] = "#7895a3";
    if (l.id === "boundary_2" || l.id === "boundary_disputed") Object.assign(p, { "line-color": "#4a4f55", "line-opacity": 1, "line-width": ["interpolate", ["linear"], ["zoom"], 0, 0.7, 3, 1.2, 6, 2, 12, 3.5] });
    if (l.id === "boundary_3") p["line-color"] = "#84898c";
  }
  return { ...l, paint: p } as LayerSpecification;
}
const cache = new Map<boolean, Promise<StyleSpecification>>();
/** OpenFreeMapの見た目を読み、地名を日本語優先に変える。 */
export function loadStyle(dark: boolean): Promise<StyleSpecification> {
  if (!cache.has(dark)) cache.set(dark, fetch(URL_).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then((s: StyleSpecification) => ({
    ...s, layers: s.layers.map((l) => {
      const x = l.type === "symbol" && JSON.stringify(l.layout?.["text-field"] ?? "").includes('"name') ? { ...l, layout: { ...l.layout, "text-field": JA as never } } : l;
      return dark ? darken(x) : x;
    }),
  })).catch((e) => { cache.delete(dark); throw e; }));
  return cache.get(dark)!;
}
export function pinImage(k: Category): ImageData {
  const n = 52, c = document.createElement("canvas"); c.width = c.height = n;
  const x = c.getContext("2d")!; x.scale(n / 28, n / 28); x.translate(2, 2);
  const p = new Path2D(CATEGORY_SHAPE[k]); x.lineJoin = "round"; x.strokeStyle = "#fff"; x.lineWidth = 4; x.stroke(p); x.fillStyle = CATEGORY_COLOR[k]; x.fill(p);
  return x.getImageData(0, 0, n, n);
}
export const FONT = "'Hiragino Sans', system-ui, sans-serif";
export const isDark = () => matchMedia("(prefers-color-scheme: dark)").matches;
