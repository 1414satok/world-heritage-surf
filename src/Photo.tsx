import type { Fit } from "./photoFit";
import "./photo.css";

type Props = { src: string; alt: string; fit: Fit; focus?: string; eager?: boolean };
/** 枠いっぱいに切り取るか、全体を見せて余白を同じ写真のぼかしで埋める。 */
export function Photo({ src, alt, fit, focus = "50% 50%", eager }: Props) {
  const loading = eager ? "eager" : "lazy";
  return (
    <div className="photo">
      {fit === "contain" && <img className="photo-blur" src={src} alt="" aria-hidden="true" loading={loading} />}
      <img src={src} alt={alt} loading={loading} style={{ objectFit: fit, objectPosition: fit === "cover" ? focus : "50% 40%" }} />
    </div>
  );
}
