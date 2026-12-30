import { useEffect, useRef, useState } from "react";
import { AttributionControl, Map as GLMap, type GeoJSONSource, type MapMouseEvent } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { CATEGORY, place, type Category, type Data, type Site } from "./data";
import { filterCount, type Filter } from "./filter";
import { Icon, Shape } from "./icons";
import { FONT, isDark, loadStyle, pinImage } from "./mapStyle";
import { Photo } from "./Photo";
import { openSite } from "./route";
import { useRecords } from "./store";

const points = (list: Site[]) => ({ type: "FeatureCollection" as const, features: list.filter((s) => s.lat != null).map((s) => ({
  type: "Feature" as const, properties: { id: s.id, k: s.k }, geometry: { type: "Point" as const, coordinates: [s.lng!, s.lat!] } })) });

function addLayers(map: GLMap, list: Site[], dark: boolean) {
  if (map.getSource("sites")) return;
  for (const k of Object.keys(CATEGORY) as Category[]) if (!map.hasImage(k)) map.addImage(k, pinImage(k), { pixelRatio: 2 });
  map.addSource("sites", { type: "geojson", data: points(list), cluster: true, clusterRadius: 42, clusterMaxZoom: 8 });
  map.addSource("selected", { type: "geojson", data: points([]) });
  map.addLayer({ id: "clusters", type: "circle", source: "sites", filter: ["has", "point_count"], paint: {
    "circle-color": dark ? "#e8eef0" : "#22343b", "circle-radius": ["step", ["get", "point_count"], 17, 10, 21, 50, 26, 150, 31], "circle-stroke-color": dark ? "#0008" : "#fffc", "circle-stroke-width": 3 } });
  map.addLayer({ id: "cluster-count", type: "symbol", source: "sites", filter: ["has", "point_count"],
    layout: { "text-field": ["to-string", ["get", "point_count"]], "text-font": ["Noto Sans Bold"], "text-size": 14, "text-allow-overlap": true }, paint: { "text-color": dark ? "#14232a" : "#fff" } });
  map.addLayer({ id: "halo", type: "circle", source: "selected", paint: { "circle-radius": 21, "circle-color": "#2f8cff", "circle-opacity": 0.35, "circle-stroke-color": "#2f8cff", "circle-stroke-width": 3 } });
  map.addLayer({ id: "pins", type: "symbol", source: "sites", filter: ["!", ["has", "point_count"]], layout: { "icon-image": ["get", "k"], "icon-allow-overlap": true, "icon-ignore-placement": true } });
}

export default function MapView({ data, list, filter, setFilter, openFilter, active }: { data: Data; list: Site[]; filter: Filter; setFilter: (f: Filter) => void; openFilter: () => void; active: boolean }) {
  const rec = useRecords();
  const box = useRef<HTMLDivElement>(null), map = useRef<GLMap | null>(null), latest = useRef(list);
  const [picked, setPicked] = useState<number[]>([]), pickedRef = useRef(picked);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [retry, setRetry] = useState(0);
  latest.current = list; pickedRef.current = picked;

  useEffect(() => {
    let gone = false, m: GLMap | undefined;
    const media = matchMedia("(prefers-color-scheme: dark)");
    const restyle = () => { const d = isDark(); loadStyle(d).then((s) => { if (gone || !m) return; m.setStyle(s, { diff: false }); m.once("style.load", () => addLayers(m!, latest.current, d)); }).catch(() => {}); };
    setState("loading");
    loadStyle(isDark()).then((style) => {
      if (gone) return;
      m = map.current = new GLMap({ container: box.current!, style, center: [20, 25], zoom: innerWidth < 700 ? 0.6 : 1.5, minZoom: 0, maxZoom: 16, attributionControl: false,
        dragRotate: false, pitchWithRotate: false, touchPitch: false, localIdeographFontFamily: FONT });
      if (import.meta.env.DEV) Object.assign(window, { __map: m });
      m.touchZoomRotate.disableRotation();
      m.addControl(new AttributionControl({ compact: false }), "bottom-right");
      m.on("load", () => { addLayers(m!, latest.current, isDark()); setState("ready"); });
      m.on("click", async (e: MapMouseEvent) => {
        const near = (r: number): [[number, number], [number, number]] => [[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]];
        if (!m!.getLayer("pins")) return;
        const ids = [...new Set(m!.queryRenderedFeatures(near(14), { layers: ["pins"] }).map((f) => Number(f.properties.id)))];
        if (ids.length) {
          if (ids.length === 1 && pickedRef.current.length === 1 && pickedRef.current[0] === ids[0]) openSite(ids[0]); else setPicked(ids);
          return;
        }
        const c = m!.queryRenderedFeatures(near(8), { layers: ["clusters"] })[0];
        if (!c) { setPicked([]); return; }
        const zoom = await (m!.getSource("sites") as GeoJSONSource).getClusterExpansionZoom(c.properties.cluster_id);
        m!.easeTo({ center: (c.geometry as { coordinates: [number, number] }).coordinates, zoom: zoom + 0.3 });
      });
      media.addEventListener("change", restyle);
    }).catch(() => { if (!gone) setState("error"); });
    return () => { gone = true; media.removeEventListener("change", restyle); m?.remove(); map.current = null; };
  }, [retry]);

  useEffect(() => { (map.current?.getSource("sites") as GeoJSONSource | undefined)?.setData(points(list)); setPicked((p) => { const ok = new Set(list.map((s) => s.id)), n = p.filter((i) => ok.has(i)); return n.length === p.length ? p : n; }); }, [list]);
  useEffect(() => { (map.current?.getSource("selected") as GeoJSONSource | undefined)?.setData(points(picked.map((i) => data.byId.get(i)!))); }, [picked, data]);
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
          {picked.map((id) => { const s = data.byId.get(id)!; return (
            <button key={id} className="map-card" onClick={() => openSite(id)}>
              <span className="map-card-photo"><Photo key={s.t} src={s.t} alt="" focus={s.o} fallback={<span />} /></span>
              <span><b>{s.ja}</b><small><Shape k={s.k} />{place(s, data)}・{s.y}年{rec.seen[id] ? "・見た" : ""}</small></span></button>); })}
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
