import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { loadDetail, type Data, type Detail, type Site } from "./data";
import { applyFilter, filterCount, NO_FILTER, type Filter } from "./filter";
import { FilterSheet } from "./FilterSheet";
import { Icon } from "./icons";
import { spread } from "./order";
import { openSite } from "./route";
import { Credit, HeroPhoto, Marks, metaOf } from "./SiteParts";
import { useRecords } from "./store";

/** 流れ。tag があればテーマの流れ。at は開いたときの位置。 */
type Flow = { list: Site[]; at: number; tag?: number };
export type Theme = { tag: number; from: number };
const AHEAD = 3, TAGS = 3;

const Slide = memo(function Slide({ s, data, now, onTag }: { s: Site; data: Data; now?: number; onTag: (tag: number, from: number) => void }) {
  const [d, setD] = useState<Detail>();
  useEffect(() => { let live = true; loadDetail(s.id).then((d) => { if (live) setD(d); }).catch(() => {}); return () => { live = false; }; }, [s.id]);
  const tags = (s.tg ?? []).filter((t) => t !== now).slice(0, TAGS);
  return <>
    <HeroPhoto s={s} d={d} />
    <div className="over">
      {s.h && <p className="hook">{s.h}</p>}
      <h2>{s.ja}</h2><p>{metaOf(s, data)}</p>
      <div className="surf-go"><button onClick={() => openSite(s.id)}>{s.h ? "解説を読む" : "くわしく見る"}</button>{tags.map((t) => <button key={t} className="tag" onClick={() => onTag(t, s.id)}>{data.tags[t][1]}</button>)}</div>
      <Credit d={d} />
    </div>
    <Marks id={s.id} />
  </>;
});

export function Surf({ data, active, theme }: { data: Data; active: boolean; theme?: Theme }) {
  const rec = useRecords(), box = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<Filter>(NO_FILTER), [sheet, setSheet] = useState(false);
  const count = useMemo(() => applyFilter(data, filter, rec).length, [data, filter, rec]);
  const mix = (f: Filter): Flow => ({ list: spread(applyFilter(data, f, rec), Math.random), at: 0 });
  const [flow, setFlow] = useState<Flow>(() => mix(NO_FILTER)), [i, setI] = useState(0);
  const base = useRef<Flow | null>(null), used = useRef(NO_FILTER);

  function follow(tag: number, from: number) {
    const s = data.byId.get(from), rest = data.sites.filter((x) => x.id !== from && x.tg?.includes(tag));
    if (flow.tag == null) base.current = { ...flow, at: i };
    setFlow({ list: [...(s ? [s] : []), ...spread(rest, Math.random, s ? [s] : [])], at: 0, tag }); setI(0);
  }
  function leave() { const b = base.current ?? mix(used.current); base.current = null; setFlow(b); setI(b.at); }
  function again() { base.current = null; const f = mix(used.current); setFlow(f); setI(0); }
  const callback = useRef(follow); callback.current = follow;
  const onTag = useRef((t: number, from: number) => callback.current(t, from)).current;
  // ほかの画面で押されたテーマ
  useEffect(() => { if (theme) callback.current(theme.tag, theme.from); }, [theme]);
  // 流れが変わったら、その流れの位置へ
  useLayoutEffect(() => { const b = box.current; if (b) b.scrollTop = flow.at * b.clientHeight; }, [flow]);
  // 画面の高さが変わっても、見ている遺産からずれないようにする
  const at = useRef(i); at.current = i;
  useEffect(() => { const b = box.current!; let h = b.clientHeight; const o = new ResizeObserver(() => { if (b.clientHeight !== h) { h = b.clientHeight; b.scrollTop = at.current * h; } }); o.observe(b); return () => o.disconnect(); }, []);
  useEffect(() => {
    if (!active) return;
    const k = (e: KeyboardEvent) => {
      const n = e.key === "ArrowDown" || e.key === "PageDown" ? 1 : e.key === "ArrowUp" || e.key === "PageUp" ? -1 : 0, b = box.current;
      if (!n || !b || b.closest("[inert]") || document.querySelector("dialog[open]")) return;
      e.preventDefault(); b.scrollTo({ top: (at.current + n) * b.clientHeight, behavior: "smooth" });
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [active]);
  function close() { setSheet(false); if (used.current !== filter) { used.current = filter; again(); } }

  const n = filterCount(filter), end = i >= flow.list.length;
  return (
    <div className="surf">
      <div className="surf-scroll" ref={box} tabIndex={-1} onScroll={(e) => { const b = e.currentTarget, x = Math.round(b.scrollTop / b.clientHeight); if (b.clientHeight && x !== i) setI(x); }}>
        {flow.list.map((s, j) => <section key={s.id} aria-label={s.ja} inert={j !== i}>{j >= i - 1 && j <= i + AHEAD && <Slide s={s} data={data} now={flow.tag} onTag={onTag} />}</section>)}
        <section className="surf-end">{flow.list.length === 0 ? <><p>条件に合う遺産がありません。</p><button className="main" onClick={() => setSheet(true)}>絞り込みを変える</button></>
          : flow.tag != null ? <><p>「{data.tags[flow.tag][1]}」はここまでです。</p><button className="main" onClick={leave}>元の流れに戻る</button></>
          : <><p>{flow.list.length.toLocaleString()}件すべて流れました。</p><button className="main" onClick={again}>混ぜ直して最初から</button></>}</section>
      </div>
      <div className="surf-top">
        <h1 className="surf-name">サーフィン</h1>
        {flow.tag != null ? <button className="surf-theme" onClick={leave} aria-label={`テーマ「${data.tags[flow.tag][1]}」をやめて、元の流れに戻る`}><span>{data.tags[flow.tag][1]}</span><small>{end ? flow.list.length : i + 1}/{flow.list.length}</small><Icon n="close" size={20} /></button> : <span />}
        <button aria-pressed={n > 0} aria-label={n ? `絞り込み ${n}件の条件` : "絞り込み"} onClick={() => setSheet(true)}><Icon n="filter" />{n > 0 && n}</button>
      </div>
      {sheet && <FilterSheet data={data} value={filter} set={setFilter} count={count} onClose={close} />}
    </div>
  );
}
