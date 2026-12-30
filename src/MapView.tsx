import { useEffect, useRef, useState } from "react";
import { AttributionControl, Map as GLMap, type GeoJSONSource, type MapMouseEvent } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { CATEGORY, place, type Category, type Data, type Site } from "./data";
import { filterCount, type Filter } from "./filter";
import { Icon, Shape } from "./icons";
import { FONT, isDark, loadStyle, pinImage } from "./mapStyle";
import { Photo } from "./Photo";
import { loadPlaces, makeIndex, type Pick, type Places } from "./places";
import { openSite } from "./route";
import { useRecords } from "./store";

const collect = (features: GeoJSON.Feature[]) => ({ type: "FeatureCollection" as const, features });
type Index = ReturnType<typeof makeIndex>;
/** 選んだ遺産の全地点。押した場所は here にする。 */
const chosen = (picked: Pick[], data: Data, places: Places) => collect(picked.flatMap(({ id, at }) => {
  const s = data.byId.get(id)!;
  return (places.get(id) ?? [{ lat: s.lat!, lng: s.lng! }]).map((p, i) => ({ type: "Feature" as const, properties: { k: s.k, here: at.includes(i) }, geometry: { type: "Point" as const, coordinates: [p.lng, p.lat] } }));
}));

function addLayers(map: GLMap, pins: GeoJSON.Feature[], sel: ReturnType<typeof collect>) {
  if (map.getSource("sites")) return;
  for (const k of Object.keys(CATEGORY) as Category[]) if (!map.hasImage(k)) map.addImage(k, pinImage(k), { pixelRatio: 2 });
  map.addSource("sites", { type: "geojson", data: collect(pins) });
  map.addSource("selected", { type: "geojson", data: sel });
  map.addLayer({ id: "clusters", type: "circle", source: "sites", filter: ["has", "count"], paint: {
    "circle-color": "#22343b", "circle-radius": ["step", ["get", "count"], 17, 10, 21, 50, 26, 150, 31], "circle-stroke-color": "#fffc", "circle-stroke-width": 3 } });
  map.addLayer({ id: "cluster-count", type: "symbol", source: "sites", filter: ["has", "count"],
    layout: { "text-field": ["to-string", ["get", "count"]], "text-font": ["Noto Sans Bold"], "text-size": 14, "text-allow-overlap": true }, paint: { "text-color": "#fff" } });
  map.addLayer({ id: "pins", type: "symbol", source: "sites", filter: ["!", ["has", "count"]], layout: { "icon-image": ["get", "k"], "icon-allow-overlap": true, "icon-ignore-placement": true } });
  // 選んだ遺産は、まとめ表示の上にも全地点を出す。押した場所の輪は大きくする
  map.addLayer({ id: "halo", type: "circle", source: "selected", paint: { "circle-radius": ["case", ["get", "here"], 21, 14], "circle-color": "#2f8cff", "circle-opacity": 0.35, "circle-stroke-color": "#2f8cff", "circle-stroke-width": ["case", ["get", "here"], 3, 2] } });
  map.addLayer({ id: "mates", type: "symbol", source: "selected", layout: { "icon-image": ["get", "k"], "icon-size": ["case", ["get", "here"], 1, 0.75], "icon-allow-overlap": true, "icon-ignore-placement": true, "symbol-sort-key": ["case", ["get", "here"], 1, 0] } });
}

export default function MapView({ data, list, filter, setFilter, openFilter, active }: { data: Data; list: Site[]; filter: Filter; setFilter: (f: Filter) => void; openFilter: () => void; active: boolean }) {
  const rec = useRecords();
  const box = useRef<HTMLDivElement>(null), map = useRef<GLMap | null>(null), latest = useRef(list), index = useRef<Index | null>(null), places = useRef<Places>(new Map());
  const [picked, setPicked] = useState<Pick[]>([]), pickedRef = useRef(picked);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [retry, setRetry] = useState(0);
  latest.current = list; pickedRef.current = picked;
  const pins = (m: GLMap) => index.current?.at(m.getZoom()) ?? [];
  const draw = (m: GLMap) => addLayers(m, pins(m), chosen(pickedRef.current, data, places.current));

  useEffect(() => {
    let gone = false, m: GLMap | undefined;
    const media = matchMedia("(prefers-color-scheme: dark)");
    const restyle = () => { loadStyle(isDark()).then((s) => { if (gone || !m) return; m.setStyle(s, { diff: false }); m.once("style.load", () => draw(m!)); }).catch(() => {}); };
    setState("loading");
    Promise.all([loadStyle(isDark()), loadPlaces()]).then(([style, p]) => {
      if (gone) return;
      places.current = p; index.current = makeIndex(latest.current, p);
      m = map.current = new GLMap({ container: box.current!, style, center: [20, 25], zoom: innerWidth < 700 ? 0.6 : 1.5, minZoom: 0, maxZoom: 16, attributionControl: false,
        dragRotate: false, pitchWithRotate: false, touchPitch: false, localIdeographFontFamily: FONT });
      if (import.meta.env.DEV) Object.assign(window, { __map: m });
      m.touchZoomRotate.disableRotation();
      m.addControl(new AttributionControl({ compact: false }), "bottom-right");
      m.on("load", () => { draw(m!); setState("ready"); });
      // 縮尺の段が変わったときだけ、ピンを入れ替える
      let step = NaN;
      m.on("zoom", () => { const z = Math.floor(m!.getZoom()); if (z !== step) { step = z; (m!.getSource("sites") as GeoJSONSource | undefined)?.setData(collect(pins(m!))); } });
      m.on("click", (e: MapMouseEvent) => {
        const near = (r: number): [[number, number], [number, number]] => [[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]];
        if (!m!.getLayer("pins")) return;
        const hit = new Map<number, Set<number>>();
        for (const f of m!.queryRenderedFeatures(near(14), { layers: ["pins"] })) { const id = Number(f.properties.id); hit.set(id, new Set([...(hit.get(id) ?? []), ...JSON.parse(f.properties.at) as number[]])); }
        const next = [...hit].map(([id, at]) => ({ id, at: [...at].sort((a, b) => a - b) }));
        if (next.length) {
          const now = pickedRef.current;
          if (next.length === 1 && now.length === 1 && now[0].id === next[0].id && String(now[0].at) === String(next[0].at)) openSite(next[0].id); else setPicked(next);
          return;
        }
        const c = m!.queryRenderedFeatures(near(8), { layers: ["clusters"] })[0];
        if (!c) { setPicked([]); return; }
        const zoom = index.current!.expand(c.properties.cluster);
        m!.easeTo({ center: (c.geometry as unknown as { coordinates: [number, number] }).coordinates, zoom: zoom + 0.3 });
      });
      media.addEventListener("change", restyle);
    }).catch(() => { if (!gone) setState("error"); });
    return () => { gone = true; media.removeEventListener("change", restyle); m?.remove(); map.current = null; };
  }, [retry]);

  useEffect(() => { const m = map.current;
    if (index.current) index.current = makeIndex(list, places.current);
    if (m) (m.getSource("sites") as GeoJSONSource | undefined)?.setData(collect(pins(m)));
    setPicked((p) => { const ok = new Set(list.map((s) => s.id)), n = p.filter((i) => ok.has(i.id)); return n.length === p.length ? p : n; }); }, [list]);
  useEffect(() => { (map.current?.getSource("selected") as GeoJSONSource | undefined)?.setData(chosen(picked, data, places.current)); }, [picked, data]);
  useEffect(() => { if (active) map.current?.resize(); }, [active]);

  const n = filterCount(filter);
  return (
    <div className="panel">
      <div className="map-area">
        <div ref={box} className="map" aria-label="世界遺産の地図" />
        <p className="map-count" aria-live="polite">{list.length.toLocaleString()}件</p>
        {state === "loading" && <p className="map-note">地図を読み込んでいます</p>}
        {state === "error" && <div className="map-note"><p>地図を読み込めませんでした。通信を確かめてください。</p><button className="main" onClick={() => setRetry(retry + 1)}>もう一度読み込む</button></div>}
        {picked.length > 0 && <div className="map-cards">
          {picked.length > 1 && <p>この場所に{picked.length}件</p>}
          {picked.map(({ id, at }) => { const s = data.byId.get(id)!, all = places.current.get(id); return (
            <button key={id} className="map-card" onClick={() => openSite(id)}>
              <span className="map-card-photo"><Photo key={s.t} src={s.t} alt="" focus={s.o} fallback={<span />} /></span>
              <span><b>{s.ja}</b><small><Shape k={s.k} />{place(s, data)}・{s.y}年{rec.seen[id] ? "・見た" : ""}</small>
                {all && <small className="map-place">全{all.length}か所のうち、{at.length === 1 ? `ここは${all[at[0]].name}` : `ここに${at.length}か所`}</small>}</span></button>); })}
          <button className="icon map-close" aria-label="カードを閉じる" onClick={() => setPicked([])}><Icon n="close" /></button>
        </div>}
      </div>
      <div className="tools map-tools">
        {(Object.keys(CATEGORY) as Category[]).map((k) => <button key={k} aria-pressed={filter.cat.includes(k)} onClick={() => setFilter({ ...filter, cat: filter.cat.includes(k) ? filter.cat.filter((x) => x !== k) : [...filter.cat, k] })}><Shape k={k} />{CATEGORY[k].slice(0, 2)}</button>)}
        <button aria-pressed={n > 0} onClick={openFilter}><Icon n="filter" />絞り込み{n > 0 && ` ${n}`}</button>
      </div>
    </div>
  );
}
