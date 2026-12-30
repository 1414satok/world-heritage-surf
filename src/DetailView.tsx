import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { BASIS, CATEGORY, CRITERIA, loadDetail, place, REGION, type Data, type Detail, type Site } from "./data";
import { Icon, Shape, type IconName } from "./icons";
import { Photo } from "./Photo";
import { closeSite, openSite, restoreFocus } from "./route";
import { markSeen, toggle, useRecords } from "./store";

const MiniMap = lazy(() => import("./MiniMap"));
const MARKS: [("fav" | "been" | "want"), IconName, string][] = [["fav", "fav", "お気に入り"], ["been", "been", "行った"], ["want", "want", "行きたい"]];

const sourceName = (u: string) => { const w = /^https:\/\/(ja|en)\.wikipedia\.org\/wiki\/(.+)$/.exec(u);
  return w ? `${w[1] === "ja" ? "日本語版" : "英語版"}Wikipedia「${decodeURIComponent(w[2]).replace(/_/g, " ")}」` : "UNESCO World Heritage Centre"; };

export function DetailView({ s, data }: { s: Site; data: Data }) {
  const rec = useRecords(), box = useRef<HTMLDivElement>(null), mapAt = useRef<HTMLDivElement>(null);
  const [d, setD] = useState<Detail>(), [error, setError] = useState(false), [open, setOpen] = useState<string>(), [near, setNear] = useState(false);
  const get = () => { setError(false); loadDetail(s.id).then(setD).catch(() => setError(true)); };
  useEffect(() => { get(); markSeen(s.id); box.current?.focus({ preventScroll: true }); }, [s.id]);
  useEffect(() => () => { setTimeout(restoreFocus); }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") closeSite(); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  useEffect(() => { const o = new IntersectionObserver((e) => { if (e[0].isIntersecting) setNear(true); }, { root: box.current, rootMargin: "300px" }); o.observe(mapAt.current!); return () => o.disconnect(); }, []);
  const p = d?.photos[0], where = place(s, data);
  return (
    <div className="detail" ref={box} role="dialog" aria-modal="true" aria-label={s.ja} tabIndex={-1}>
      <header className="hero">
        <Photo key={p?.largeUrl ?? s.t} src={p?.largeUrl ?? s.t} low={p ? s.t : undefined} alt={s.ja} fit={s.f} focus={s.o} eager fallback={<span>写真を表示できません</span>} />
        <button className="back" aria-label="戻る" onClick={closeSite}><Icon n="back" size={28} /></button>
        <div className="over"><h1>{s.ja}</h1><p>{where}・{s.y}年登録・{CATEGORY[s.k]}</p>{d?.content && <p className="hook">{d.content.hook}</p>}</div>
      </header>
      <div className="detail-body">
        <div className="marks">{MARKS.map(([m, i, l]) => <button key={m} aria-pressed={!!rec[m][s.id]} onClick={() => toggle(m, s.id)}><Icon n={i} fill={!!rec[m][s.id]} />{l}</button>)}</div>
        {error && <div className="notice"><p>詳しい情報を読み込めませんでした。</p><button className="main" onClick={get}>もう一度読み込む</button></div>}
        {d?.content && <article>
          {!d.content.checked && <p className="hint">この解説は、出典との照合がまだ済んでいません。</p>}
          <div className="read">{d.content.summary.split(/\n\n+/).map((t) => <p key={t}>{t}</p>)}</div>
          <h2>なぜ世界遺産なのか</h2><p className="read">{d.content.whyListed}</p>
          <h2>覚えておきたいこと</h2><ul className="facts">{d.content.keyFacts.map((t) => <li key={t}>{t}</li>)}</ul>
          <h2>つながる遺産</h2><ul className="related">{d.content.related.map((r) => { const x = data.byId.get(r.id); return x && (
            <li key={r.id}><button onClick={() => openSite(r.id)}><span className="map-card-photo"><Photo src={x.t} alt="" focus={x.o} fallback={<span />} /></span><span><b>{x.ja}</b>{r.reason}</span></button></li>); })}</ul>
        </article>}

        <h2>登録基準</h2>
        <p className="hint">押すと意味が出ます。</p>
        <div className="chips crit">{s.cr.map((c) => <button key={c} aria-expanded={open === c} onClick={() => setOpen(open === c ? undefined : c)}>{c}{d?.criteriaAdded?.criterion === c && <small>補完</small>}</button>)}</div>
        {open && <div className="crit-text"><p className="read">{CRITERIA[open]}</p>
          {d?.criteriaAdded?.criterion === open && <p className="hint">UNESCOの公開データの一覧から抜けていたため補いました。根拠: {d.criteriaAdded.basis.map((b) => BASIS[b]).join("、")}</p>}</div>}

        <h2>基本情報</h2>
        <dl>
          <dt>英語名</dt><dd lang="en">{s.en}</dd>
          <dt>国</dt><dd>{where}</dd>
          <dt>地域</dt><dd>{REGION[s.r]}</dd>
          <dt>種別</dt><dd><Shape k={s.k} /> {CATEGORY[s.k]}{s.d && <strong className="danger">危機遺産</strong>}</dd>
          <dt>登録年</dt><dd>{s.y}年{!!d?.extensions.length && `（${d.extensions.join("年、")}年に拡張または変更）`}</dd>
        </dl>

        <h2>場所</h2>
        <div ref={mapAt} className="mini-box">{near && s.lat != null && <Suspense fallback={null}><MiniMap s={s} /></Suspense>}</div>
        {d?.locationNote && <p className="hint"><strong>代表地点</strong>: {d.locationNote.name}。この遺産は広い範囲に点在するため、構成資産の1つの位置を示しています。</p>}

        {d && <><h2>もっと調べる</h2>
          <ul className="links"><li><a href={d.links.unesco} target="_blank" rel="noreferrer">UNESCOのページ（英語）</a></li>
            {d.links.wikipediaJa && <li><a href={d.links.wikipediaJa} target="_blank" rel="noreferrer">日本語版Wikipedia</a></li>}</ul></>}
        {d?.content && <><h2>解説の出典</h2><ul className="sources">{d.content.sources.map((u) => <li key={u}><a href={u} target="_blank" rel="noreferrer">{sourceName(u)}</a></li>)}</ul></>}
        {p && <p className="credit">写真: {p.author} / {p.licenseUrl ? <a href={p.licenseUrl} target="_blank" rel="noreferrer">{p.license}</a> : p.license} / <a href={p.pageUrl} target="_blank" rel="noreferrer">Wikimedia Commons</a></p>}
        <p className="credit">遺産のデータ: UNESCO（<a href="https://creativecommons.org/licenses/by-sa/4.0/deed.ja" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>）を加工。</p>
      </div>
    </div>
  );
}
