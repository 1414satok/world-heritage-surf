import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Photo } from "../src/Photo";
import { autoFit, type Fit } from "../src/photoFit";
import "./review.css";

type P = { thumbUrl: string; largeUrl: string; pageUrl: string; author: string; license: string; licenseUrl?: string };
type Site = { id: number; nameJa: string; nameEn: string; countries: string[]; category: string; photos: (P & { w: number; h: number; fit: Fit; focus?: string })[] };
type Cand = { file: string; missing?: boolean; flags: string[]; w: number; h: number; sources: string[]; photo: P; desc: string };
type Entry = { id: number; reasons: string[]; concern?: string; cleared?: boolean; picked: string | null; candidates: Cand[] };
type Override = { photo?: string | null; fit?: Fit; focus?: string; ok?: boolean; nameJa?: string };
type State = { sites: Site[]; review: Entry[]; overrides: Record<string, Override> };

const REASON: Record<string, string> = {
  none: "写真なし", look: "目で見て気になる", map: "地図・衛星写真らしい", logo: "ロゴ・紋章らしい", plaque: "銘板・看板らしい", old: "古い図版らしい",
  lowres: "低解像度", shape: "極端に細長い", license: "ライセンス不明", filetype: "形式が特殊", close: "候補で迷った", author: "作者の記載なし",
};
const ORDER = Object.keys(REASON);
const rank = (e: Entry) => Math.min(...e.reasons.map((r) => ORDER.indexOf(r)), 99);
const country = new Intl.DisplayNames("ja", { type: "region" });
const SOURCE: Record<string, string> = { wikidata: "Wikidata", "wikidata-other": "Wikidataの関連項目", "jawiki-list": "日本語版の一覧", "jawiki-article": "日本語版の記事", "enwiki-article": "英語版の記事" };

function App({ first }: { first: State }) {
  const [st, setSt] = useState(first);
  const [filter, setFilter] = useState("todo");
  const [open, setOpen] = useState<number | null>(null);
  const [limit, setLimit] = useState(60);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sites = useMemo(() => new Map(st.sites.map((s) => [s.id, s])), [st]);
  const flagged = useMemo(() => st.review.filter((e) => e.reasons.length).sort((a, b) => rank(a) - rank(b) || a.id - b.id), [st]);
  const done = (e: Entry) => !!st.overrides[e.id];
  const counts = ORDER.map((r) => [r, flagged.filter((e) => e.reasons.includes(r)).length] as const).filter(([, n]) => n);
  const list = useMemo(() => {
    const base = filter === "todo" ? flagged.filter((e) => !done(e)) : filter === "done" ? st.review.filter(done)
      : filter === "cleared" ? st.review.filter((e) => e.cleared) : filter === "all" ? [...flagged, ...st.review.filter((e) => !e.reasons.length)] : flagged.filter((e) => e.reasons.includes(filter));
    const t = q.trim().toLowerCase();
    return t ? base.filter((e) => { const s = sites.get(e.id)!; return `${s.id} ${s.nameJa} ${s.nameEn}`.toLowerCase().includes(t); }) : base;
  }, [st, filter, q]);

  async function save(id: number, value: Override | null) {
    setBusy(true); setError("");
    try {
      const r = await fetch("/__review", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, value }) });
      const j = await r.json();
      if (!r.ok) { setError(j.error); return false; }
      setSt((s) => { const overrides = { ...s.overrides }; if (j.override) overrides[id] = j.override; else delete overrides[id];
        return { sites: s.sites.map((x) => (x.id === id ? j.site : x)), review: s.review.map((x) => (x.id === id ? j.entry : x)), overrides }; });
      return true;
    } catch { setError("保存できませんでした。開発サーバーが動いているか確かめてください。"); return false; } finally { setBusy(false); }
  }
  const pick = (f: string) => { setFilter(f); setLimit(60); };
  const move = (d: number) => { const i = list.findIndex((e) => e.id === open), n = list[i + d]; setError(""); setOpen(n?.id ?? null); };
  const current = open != null ? st.review.find((e) => e.id === open) : undefined;

  return (
    <>
      <header>
        <h1>写真の確認</h1>
        <p>先に見てほしいもの {flagged.length}件のうち、残り {flagged.filter((e) => !done(e)).length}件。ほかの{st.review.length - flagged.length}件は、縮小画像で一度確かめてあります。</p>
        <div className="filters">
          <button aria-pressed={filter === "todo"} onClick={() => pick("todo")}>残り</button>
          {counts.map(([r, n]) => <button key={r} aria-pressed={filter === r} onClick={() => pick(r)}>{REASON[r]} {n}</button>)}
          <button aria-pressed={filter === "done"} onClick={() => pick("done")}>確認済み {st.review.filter(done).length}</button>
          <button aria-pressed={filter === "cleared"} onClick={() => pick("cleared")}>候補は複数、見た目は問題なし {st.review.filter((e) => e.cleared).length}</button>
          <button aria-pressed={filter === "all"} onClick={() => pick("all")}>全件</button>
          <input type="search" placeholder="名前かIDで探す" value={q} onChange={(e) => { setQ(e.target.value); setLimit(60); }} />
        </div>
      </header>
      <main>
        {!list.length && <p className="empty">該当するものはありません。</p>}
        <div className="grid">
          {list.slice(0, limit).map((e) => { const s = sites.get(e.id)!, p = s.photos[0]; return (
            <button className="card" key={e.id} onClick={() => { setError(""); setOpen(e.id); }}>
              <div className="frame">{p ? <Photo src={p.thumbUrl} alt="" fit={p.fit} focus={p.focus} /> : <span>写真なし</span>}</div>
              <b>{s.nameJa}</b>
              <small>{done(e) ? "確認済み" : [e.concern, ...e.reasons.filter((r) => r !== "look").map((r) => REASON[r])].filter(Boolean).join("、")}</small>
            </button>); })}
        </div>
        {list.length > limit && <button className="more" onClick={() => setLimit(limit + 60)}>続きを表示（残り{list.length - limit}件）</button>}
      </main>
      {current && <Detail key={current.id} e={current} s={sites.get(current.id)!} o={st.overrides[current.id] ?? {}} busy={busy} error={error}
        save={save} close={() => setOpen(null)} move={move}
        next={async (v) => { const i = list.findIndex((x) => x.id === current.id), n = list[i + 1]?.id ?? null; if (await save(current.id, v)) setOpen(n); }} />}
    </>
  );
}

function Detail({ e, s, o, busy, error, save, close, move, next }: { e: Entry; s: Site; o: Override; busy: boolean; error: string;
  save: (id: number, v: Override | null) => Promise<boolean>; close: () => void; move: (d: number) => void; next: (v: Override) => void }) {
  const p = s.photos[0];
  const [custom, setCustom] = useState("");
  useEffect(() => {
    const k = (ev: KeyboardEvent) => {
      if (ev.target instanceof HTMLInputElement) return;
      if (ev.key === "Escape") close(); if (ev.key === "ArrowRight") move(1); if (ev.key === "ArrowLeft") move(-1);
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  });
  const choose = (file: string | null) => save(s.id, { ...(o.nameJa ? { nameJa: o.nameJa } : {}), photo: file, ok: true });
  const setFocus = (ev: React.MouseEvent<HTMLElement>) => { const r = ev.currentTarget.getBoundingClientRect();
    void save(s.id, { ...o, ok: true, fit: "cover", focus: `${Math.round(((ev.clientX - r.left) / r.width) * 100)}% ${Math.round(((ev.clientY - r.top) / r.height) * 100)}%` }); };
  const fromInput = () => { let t = custom.trim(); try { t = decodeURIComponent(t); } catch { /* そのまま使う */ }
    t = t.replace(/^.*?(?:File|ファイル):/i, "").replace(/[?#].*$/, "").replace(/_/g, " ").trim(); if (t) void choose(t[0].toUpperCase() + t.slice(1)); };
  return (
    <div className="veil" onClick={close}><section role="dialog" aria-modal="true" aria-label={s.nameJa} className="detail" onClick={(ev) => ev.stopPropagation()}>
      <div className="preview"><div className="phone">{p ? <Photo src={p.largeUrl} alt={s.nameJa} fit={p.fit} focus={p.focus} eager /> : <span>写真なし</span>}</div></div>
      <div className="side">
        <h2>{s.nameJa}</h2>
        <p>{s.countries.map((c) => country.of(c)).join("、")} / {s.nameEn}</p>
        {e.reasons.length > 0 && <p className="why">気になる点: {[...e.reasons.filter((r) => r !== "look").map((r) => REASON[r]), e.concern].filter(Boolean).join("、")}</p>}
        <div className="acts">
          <button className="ok" disabled={busy} onClick={() => next({ ...o, ok: true })}>これでよい。次へ</button>
          <button onClick={() => move(1)}>保存せず次へ</button>
        </div>
        {error && <p role="alert" className="error">{error}</p>}
        <h3>写真を選ぶ</h3>
        <div className="cands">{e.candidates.map((c) => c.missing ? null : (
          <button key={c.file} disabled={busy || c.flags.includes("license")} aria-pressed={c.file === e.picked} onClick={() => choose(c.file)} title={c.file}>
            <img src={c.photo.thumbUrl} alt={c.file} loading="lazy" />
            <small>{c.w}×{c.h}・{c.sources.map((x) => SOURCE[x] ?? x).join("、")}</small></button>))}</div>
        <div className="row"><input aria-label="CommonsのURLかファイル名" placeholder="ほかの写真: CommonsのファイルページのURL" value={custom} onChange={(ev) => setCustom(ev.target.value)} />
          <button disabled={busy || !custom.trim()} onClick={fromInput}>使う</button></div>
        {p && <>
          <h3>見せ方</h3>
          <div className="row">
            {(["cover", "contain"] as Fit[]).map((f) => <button key={f} disabled={busy} aria-pressed={p.fit === f} onClick={() => save(s.id, { ...o, ok: true, fit: f })}>
              {f === "cover" ? "画面いっぱい" : "写真全体"}{autoFit(p.w, p.h) === f ? "（自動の判定）" : ""}</button>)}
          </div>
          <p>切り取る中心は、下の写真を押して決めます。</p>
          <button className="focus" disabled={busy} onClick={setFocus} aria-label="切り取る中心を選ぶ"><img src={p.thumbUrl} alt="" />
            {p.fit === "cover" && <i style={{ left: (p.focus ?? "50% 50%").split(" ")[0], top: (p.focus ?? "50% 50%").split(" ")[1] }} />}</button>
          <p className="credit"><a href={p.pageUrl} target="_blank" rel="noreferrer">Commonsで見る</a>　{p.author} / {p.license}</p>
        </>}
        <div className="row">
          <button disabled={busy} onClick={() => choose(null)}>写真なしにする</button>
          <button disabled={busy || !Object.keys(o).length} onClick={() => save(s.id, o.nameJa ? { nameJa: o.nameJa } : null)}>変更を取り消す</button>
          <button onClick={close}>閉じる</button>
        </div>
      </div>
    </section></div>
  );
}

const root = createRoot(document.getElementById("root")!);
fetch("/__review").then((r) => r.json()).then((s: State) => root.render(<App first={s} />))
  .catch(() => root.render(<p>データを読み込めませんでした。npm run build:data を実行してから開き直してください。</p>));
