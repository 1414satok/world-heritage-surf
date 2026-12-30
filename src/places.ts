import Supercluster from "supercluster";
import type { Category, Site } from "./data";

/** 地図の地点。複数の地点をもつ遺産だけが入っている。 */
export type Place = { name: string; lat: number; lng: number; n: number };
export type Places = Map<number, Place[]>;
let all: Promise<Places> | undefined;
export function loadPlaces(): Promise<Places> {
  return (all ??= fetch(import.meta.env.BASE_URL + "data/places.json").then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .then((j: Record<string, [string, number, number, number][]>) => new Map(Object.entries(j).map(([id, l]) => [Number(id), l.map(([name, lat, lng, n]) => ({ name, lat, lng, n }))])))
    .catch((e) => { all = undefined; throw e; }));
}
/** 地図で選んだもの。at は、その場所にある地点の番号 */
export type Pick = { id: number; at: number[] };

type Pin = { id: number; k: Category; at: number };
type Sum = { m: Record<number, number[]> };
type Feature = GeoJSON.Feature<GeoJSON.Point, Record<string, unknown>>;
export const CLUSTER_MAX = 8;

/** ピンをまとめる。数字を地点の数ではなく遺産の数にするため、地図の機能を使わず自前で数える。 */
export function makeIndex(list: Site[], places: Places) {
  const index = new Supercluster<Pin, Sum>({ radius: 42, extent: 512, maxZoom: CLUSTER_MAX, map: (p) => ({ m: { [p.id]: [p.at] } }),
    reduce: (a, b) => { const m = { ...a.m }; for (const id in b.m) m[id] = m[id] ? [...m[id], ...b.m[id]] : b.m[id]; a.m = m; } });
  const kind = new Map(list.map((s) => [s.id, s.k]));
  index.load(list.flatMap((s) => {
    const l = places.get(s.id) ?? (s.lat != null ? [{ lat: s.lat, lng: s.lng! }] : []);
    return l.map((p, at) => ({ type: "Feature" as const, properties: { id: s.id, k: s.k, at }, geometry: { type: "Point" as const, coordinates: [p.lng, p.lat] } }));
  }));
  const cache = new Map<number, Feature[]>();
  return {
    at(zoom: number): Feature[] {
      const z = Math.max(0, Math.min(CLUSTER_MAX + 1, Math.floor(zoom)));
      if (!cache.has(z)) cache.set(z, index.getClusters([-180, -90, 180, 90], z).map((f) => {
        const p = f.properties as Partial<Pin & Sum> & { cluster?: boolean; cluster_id?: number };
        if (!p.cluster) return { ...f, properties: { id: p.id, k: p.k, at: JSON.stringify([p.at]) } };
        const ids = Object.keys(p.m!);
        // 1つの遺産の地点だけなら、数字ではなくその遺産のピンにする
        return { ...f, properties: ids.length === 1 ? { id: Number(ids[0]), k: kind.get(Number(ids[0])), at: JSON.stringify(p.m![Number(ids[0])]) } : { count: ids.length, cluster: p.cluster_id } };
      }));
      return cache.get(z)!;
    },
    expand: (cluster: number) => index.getClusterExpansionZoom(cluster),
  };
}
/** 全部の地点が入る範囲。日付変更線をまたぐときは、短いほうで囲む。 */
export function boundsOf(l: { lat: number; lng: number }[]): [[number, number], [number, number]] {
  const x = l.map((p) => p.lng).sort((a, b) => a - b), y = l.map((p) => p.lat);
  let gap = x[0] + 360 - x[x.length - 1], west = x[0], east = x[x.length - 1];
  for (let i = 1; i < x.length; i++) if (x[i] - x[i - 1] > gap) { gap = x[i] - x[i - 1]; west = x[i]; east = x[i - 1] + 360; }
  return [[west, Math.min(...y)], [east, Math.max(...y)]];
}
