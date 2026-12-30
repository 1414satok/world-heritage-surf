import { useEffect, useRef, useState } from "react";
import { loadDetail, type Data, type Detail } from "./data";
import { Icon } from "./icons";
import { openSite } from "./route";
import { Article, Credit, HeroPhoto, Marks, metaOf, Themes } from "./SiteParts";
import { markSeen } from "./store";
import { label, shift, siteOn, todayJst } from "./schedule";

export function Today({ data, active, onTag }: { data: Data; active: boolean; onTag: (tag: number, from: number) => void }) {
  const [now, setNow] = useState(todayJst), [date, setDate] = useState(now), box = useRef<HTMLDivElement>(null);
  const s = data.byId.get(siteOn(date, data))!;
  const [got, setGot] = useState<{ id: number; d: Detail }>(), [error, setError] = useState(false), d = got?.id === s.id ? got.d : undefined;
  const get = () => { setError(false); loadDetail(s.id).then((d) => setGot({ id: s.id, d })).catch(() => setError(true)); };
  useEffect(get, [s.id]);
  useEffect(() => { box.current?.scrollTo(0, 0); }, [date]);
  useEffect(() => { if (active) markSeen(s.id); }, [active, s.id]);
  // 開いたまま日付が変わったら、今日を見ていたときだけ新しい日に移す
  useEffect(() => {
    const check = () => { const t = todayJst(); if (document.hidden || t === now) return; setDate((d) => (d === now ? t : d)); setNow(t); };
    document.addEventListener("visibilitychange", check); const timer = setInterval(check, 60_000);
    return () => { document.removeEventListener("visibilitychange", check); clearInterval(timer); };
  }, [now]);
  return (
    <div className="today" ref={box}>
      <header className="hero"><HeroPhoto s={s} d={d} />
        <div className="date">
          <button aria-label="前の日" disabled={date <= data.today.start} onClick={() => setDate(shift(date, -1))}><Icon n="back" /></button>
          <h1 aria-live="polite">{label(date)}</h1>
          {date < now && <><button aria-label="次の日" onClick={() => setDate(shift(date, 1))}><Icon n="next" /></button><button className="date-now" onClick={() => setDate(now)}>今日へ</button></>}
        </div>
        <div className="over"><h2>{s.ja}</h2><p>{metaOf(s, data)}</p><p className="hook">{s.h}</p></div>
      </header>
      <div className="detail-body">
        <Marks id={s.id} />
        {error && <div className="notice"><p>解説を読み込めませんでした。</p><button className="main" onClick={get}>もう一度読み込む</button></div>}
        {d && <Article d={d} data={data} />}
        <Themes s={s} data={data} onTag={(t) => onTag(t, s.id)} />
        <p className="more"><button className="main" onClick={() => openSite(s.id)}>場所や登録基準、出典を見る</button></p>
        <Credit d={d} />
      </div>
    </div>
  );
}
