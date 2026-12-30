import { useEffect, useRef, useState } from "react";
import { AttributionControl, Map as GLMap, type GeoJSONSource } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Site } from "./data";
import { FONT, isDark, loadStyle, pinImage } from "./mapStyle";
import { boundsOf, type Place } from "./places";

const FIRST = 5, PAD = 36;
const point = (p: { lat: number; lng: number }, properties = {}) => ({ type: "Feature" as const, properties, geometry: { type: "Point" as const, coordinates: [p.lng, p.lat] } });

/** 詳細の地図。地点が複数なら全部が入る縮尺にし、下の一覧を押すとその地点に寄る。 */
export default function MiniMap({ s, places }: { s: Site; places?: Place[] }) {
  const box = useRef<HTMLDivElement>(null), map = useRef<GLMap | null>(null), wrap = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false), [open, setOpen] = useState(false), [on, setOn] = useState<number>();
  useEffect(() => {
    let m: GLMap | undefined, gone = false;
    const all = places ?? [{ lat: s.lat!, lng: s.lng! }];
    setOn(undefined); setOpen(false);
    loadStyle(isDark()).then((style) => {
      if (gone) return;
      m = map.current = new GLMap({ container: box.current!, style, interactive: false, attributionControl: false, localIdeographFontFamily: FONT, minZoom: -1,
        ...(places ? { bounds: boundsOf(all), fitBoundsOptions: { padding: PAD, maxZoom: 9 } } : { center: [s.lng!, s.lat!], zoom: 3.6 }) });
      if (import.meta.env.DEV) Object.assign(window, { __mini: m });
      m.addControl(new AttributionControl({ compact: false }), "bottom-right");
      m.on("load", () => {
        m!.addImage("pin", pinImage(s.k), { pixelRatio: 2 });
        m!.addSource("on", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        m!.addLayer({ id: "on", type: "circle", source: "on", paint: { "circle-radius": 21, "circle-color": "#2f8cff", "circle-opacity": 0.35, "circle-stroke-color": "#2f8cff", "circle-stroke-width": 3 } });
        m!.addSource("here", { type: "geojson", data: { type: "FeatureCollection", features: all.map((p) => point(p)) } });
        m!.addLayer({ id: "here", type: "symbol", source: "here", layout: { "icon-image": "pin", "icon-allow-overlap": true, "icon-ignore-placement": true } });
      });
    }).catch(() => { if (!gone) setError(true); });
    return () => { gone = true; map.current = null; m?.remove(); };
  }, [s, places]);

  function go(i?: number) {
    const m = map.current, p = i == null ? undefined : places![i];
    setOn(i);
    (m?.getSource("on") as GeoJSONSource | undefined)?.setData({ type: "FeatureCollection", features: p ? [point(p)] : [] });
    if (p) m?.flyTo({ center: [p.lng, p.lat], zoom: 9, duration: 900 }); else m?.fitBounds(boundsOf(places!), { padding: PAD, maxZoom: 9, duration: 900 });
    wrap.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  return <>
    <div className="mini-box" ref={wrap}>{error ? <p>地図を読み込めませんでした。</p> : <div ref={box} className="mini" role="img" aria-label={places ? `${s.ja}の${places.length}か所の位置` : `${s.ja}の位置`} />}
      {on != null && <button className="mini-all" onClick={() => go()}>全体に戻す</button>}</div>
    {places && <>
      <p className="hint">{places.length}か所に分かれています。押すと地図が寄ります。</p>
      <ul className="places">{places.slice(0, open ? undefined : FIRST).map((p, i) => <li key={p.name}><button aria-pressed={on === i} onClick={() => go(i)}><span>{p.name}</span>{p.n > 1 && <small>資産{p.n}件</small>}</button></li>)}</ul>
      {places.length > FIRST && !open && <button className="plain" onClick={() => setOpen(true)}>すべて見る（{places.length}か所）</button>}
    </>}
  </>;
}
