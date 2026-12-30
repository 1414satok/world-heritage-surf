import { place, CATEGORY, type Data, type Detail, type Site } from "./data";
import { Icon, type IconName } from "./icons";
import { Photo } from "./Photo";
import { openSite } from "./route";
import { toggle, useRecords } from "./store";

const MARKS: [("fav" | "been" | "want"), IconName, string][] = [["fav", "fav", "お気に入り"], ["been", "been", "行った"], ["want", "want", "行きたい"]];
export function Marks({ id }: { id: number }) {
  const rec = useRecords();
  return <div className="marks">{MARKS.map(([m, i, l]) => <button key={m} aria-pressed={!!rec[m][id]} onClick={() => toggle(m, id)}><Icon n={i} fill={!!rec[m][id]} />{l}</button>)}</div>;
}
export const metaOf = (s: Site, data: Data) => `${place(s, data)}・${s.y}年登録・${CATEGORY[s.k]}`;
export function HeroPhoto({ s, d }: { s: Site; d?: Detail }) {
  const p = d?.photos[0];
  return <Photo key={p?.largeUrl ?? s.t} src={p?.largeUrl ?? s.t} low={p ? s.t : undefined} alt={s.ja} fit={s.f} focus={s.o} eager fallback={<span>写真を表示できません</span>} />;
}
export function Article({ d, data }: { d: Detail; data: Data }) {
  const c = d.content;
  return c && <article>
    {!c.checked && <p className="hint">この解説は、出典との照合がまだ済んでいません。</p>}
    <div className="read">{c.summary.split(/\n\n+/).map((t) => <p key={t}>{t}</p>)}</div>
    <h2>なぜ世界遺産なのか</h2><p className="read">{c.whyListed}</p>
    <h2>覚えておきたいこと</h2><ul className="facts">{c.keyFacts.map((t) => <li key={t}>{t}</li>)}</ul>
    <h2>つながる遺産</h2><ul className="related">{c.related.map((r) => { const x = data.byId.get(r.id); return x && (
      <li key={r.id}><button onClick={() => openSite(r.id)}><span className="map-card-photo"><Photo src={x.t} alt="" focus={x.o} fallback={<span />} /></span><span><b>{x.ja}</b>{r.reason}</span></button></li>); })}</ul>
  </article>;
}
export function Themes({ s, data, onTag }: { s: Site; data: Data; onTag: (tag: number) => void }) {
  return !!s.tg?.length && <><h2>テーマでつながる</h2><div className="chips">{s.tg.map((t) => <button key={t} onClick={() => onTag(t)}>{data.tags[t][1]}</button>)}</div></>;
}
export function Credit({ d }: { d?: Detail }) {
  const p = d?.photos[0];
  return p ? <p className="credit">写真: {p.author} / {p.licenseUrl ? <a href={p.licenseUrl} target="_blank" rel="noreferrer">{p.license}</a> : p.license} / <a href={p.pageUrl} target="_blank" rel="noreferrer">Wikimedia Commons</a></p> : null;
}
