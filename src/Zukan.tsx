import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { place, type Data, type Site } from "./data";
import { filterCount, NO_FILTER, search, sortSites, type Filter, type Sort } from "./filter";
import { Icon } from "./icons";
import { Photo } from "./Photo";
import { openSite } from "./route";
import { useRecords } from "./store";

const Card = memo(function Card({ s, where, fav, been, want }: { s: Site; where: string; fav: boolean; been: boolean; want: boolean }) {
  return (
    <li><button className="card" onClick={() => openSite(s.id)}>
      <div className="card-photo"><Photo src={s.t} alt="" focus={s.o} fallback={<span>写真を表示できません</span>} />
        {(fav || been || want) && <span className="card-marks">{fav && <Icon n="fav" fill size={18} />}{been && <Icon n="been" fill size={18} />}{want && <Icon n="want" fill size={18} />}</span>}</div>
      <b>{s.ja}</b><small>{where}・{s.y}年</small>
    </button></li>
  );
});

export function Zukan({ data, list, filter, setFilter, openFilter, openRecords }: { data: Data; list: Site[]; filter: Filter; setFilter: (f: Filter) => void; openFilter: () => void; openRecords: () => void }) {
  const rec = useRecords();
  const [q, setQ] = useState(""), dq = useDeferredValue(q);
  const [sort, setSort] = useState<Sort>("new");
  const [limit, setLimit] = useState(60);
  const box = useRef<HTMLDivElement>(null), end = useRef<HTMLDivElement>(null);
  const shown = useMemo(() => sortSites(search(list, dq), sort, data), [list, dq, sort, data]);
  const seen = useMemo(() => data.sites.filter((s) => rec.seen[s.id]).length, [rec.seen, data]);
  useEffect(() => { setLimit(60); box.current?.scrollTo(0, 0); }, [dq, sort, filter]);
  useEffect(() => {
    const o = new IntersectionObserver((e) => { if (e[0].isIntersecting) setLimit((n) => n + 60); }, { root: box.current, rootMargin: "800px" });
    o.observe(end.current!); return () => o.disconnect();
  }, [limit, shown.length]);
  const n = filterCount(filter);
  return (
    <div className="panel">
      <div className="scroll" ref={box}>
        <header className="zukan-head">
          <div className="title"><h1>図鑑</h1><button className="plain" onClick={openRecords}>見た {seen.toLocaleString()} / {data.sites.length.toLocaleString()}</button></div>
          <label className="search"><Icon n="search" /><input type="search" enterKeyHint="search" placeholder="名前や国で探す" aria-label="名前や国で探す" value={q}
            onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} /></label>
          <p aria-live="polite">{filter.tag && `「${filter.tag}」 `}{shown.length.toLocaleString()}件</p>
        </header>
        {shown.length === 0 && <div className="empty"><p>条件に合う遺産がありません。</p><button className="main" onClick={() => { setQ(""); setFilter(NO_FILTER); }}>検索と絞り込みを外す</button></div>}
        <ul className="grid">{shown.slice(0, limit).map((s) => <Card key={s.id} s={s} where={place(s, data)} fav={!!rec.fav[s.id]} been={!!rec.been[s.id]} want={!!rec.want[s.id]} />)}</ul>
        <div ref={end} />
      </div>
      <div className="tools">
        <button aria-pressed={n > 0} onClick={openFilter}><Icon n="filter" />絞り込み{n > 0 && ` ${n}`}</button>
        <label className="sort"><span>並べ替え</span><select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          <option value="new">登録が新しい順</option><option value="old">登録が古い順</option><option value="name">名前順</option><option value="country">国順</option></select></label>
      </div>
    </div>
  );
}
