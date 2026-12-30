import { useState, type ReactNode } from "react";
import type { Fit } from "./photoFit";
import "./photo.css";

type Props = { src?: string; low?: string; alt: string; fit?: Fit; focus?: string; eager?: boolean; fallback?: ReactNode };
/** 枠いっぱいに切り取るか、全体を見せて余白を同じ写真のぼかしで埋める。読めないときは代わりの文字を出す。 */
export function Photo({ src, low, alt, fit = "cover", focus = "50% 50%", eager, fallback }: Props) {
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(!low);
  const loading = eager ? "eager" : "lazy";
  const style = { objectFit: fit, objectPosition: fit === "cover" ? focus : "50% 40%" };
  if (!src || failed) return <div className="photo photo-none">{fallback ?? <span>{alt}</span>}</div>;
  return (
    <div className="photo">
      {fit === "contain" && <img crossOrigin="anonymous" className="photo-blur" src={low ?? src} alt="" aria-hidden="true" loading={loading} decoding="async" />}
      {low && !ready && <img crossOrigin="anonymous" src={low} alt="" aria-hidden="true" style={style} />}
      <img crossOrigin="anonymous" src={src} alt={alt} loading={loading} decoding="async" style={{ ...style, opacity: ready ? 1 : 0 }} onLoad={() => setReady(true)} onError={() => setFailed(true)} />
    </div>
  );
}
