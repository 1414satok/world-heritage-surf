import { useEffect, useRef, useState } from "react";
import { AttributionControl, Map as GLMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Site } from "./data";
import { FONT, isDark, loadStyle, pinImage } from "./mapStyle";

export default function MiniMap({ s }: { s: Site }) {
  const box = useRef<HTMLDivElement>(null), [error, setError] = useState(false);
  useEffect(() => {
    let m: GLMap | undefined, gone = false;
    loadStyle(isDark()).then((style) => {
      if (gone) return;
      m = new GLMap({ container: box.current!, style, center: [s.lng!, s.lat!], zoom: 3.6, interactive: false, attributionControl: false, localIdeographFontFamily: FONT });
      m.addControl(new AttributionControl({ compact: false }), "bottom-right");
      m.on("load", () => {
        m!.addImage("pin", pinImage(s.k), { pixelRatio: 2 });
        m!.addSource("here", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [s.lng!, s.lat!] } } });
        m!.addLayer({ id: "here", type: "symbol", source: "here", layout: { "icon-image": "pin", "icon-allow-overlap": true } });
      });
    }).catch(() => { if (!gone) setError(true); });
    return () => { gone = true; m?.remove(); };
  }, [s]);
  return error ? <p>地図を読み込めませんでした。</p> : <div ref={box} className="mini" role="img" aria-label={`${s.ja}の位置`} />;
}
