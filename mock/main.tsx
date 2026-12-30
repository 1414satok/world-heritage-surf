import { useState } from "react";
import { createRoot } from "react-dom/client";
import data from "./samples.json";
import "./mock.css";

type Sample = (typeof data)[number];
const surf = data.filter((s) => s.hook);
const petra = data.find((s) => s.id === 326)!;
const goreme = data.find((s) => s.id === 357)!;
const KIND: Record<string, string> = { Cultural: "文化遺産", Natural: "自然遺産", Mixed: "複合遺産" };
const meta = (s: Sample) => `${s.countries.join("、")}・${s.year}年登録・${KIND[s.category]}`;

const SUMMARY = [
  "入口は、砂岩が割れてできた細い谷です。狭いところの幅は3〜4メートル。薄暗い道を抜けると、高さ約40メートルの正面が目の前に立ちます。石を積んだのではなく、崖を彫ってつくったものです。「宝物殿」と呼ばれていますが、王の墓だったと考えられています。",
  "つくったのはナバテア人。アラビアの香料、中国の絹、インドの香辛料を運ぶ隊商が行き交うこの場所を、都として栄えさせました。雨が少ないうえ、降れば谷を鉄砲水が襲う土地です。彼らはダムと水路で水をそらし、貯水槽にためて、乾いた谷を人の住める街に変えました。",
];
const WHY = "ギリシャ風の柱や破風と、岩を彫って墓をつくる東方の伝統。その二つが一つの崖で出会ったことが評価されました（基準 i・iv）。水路や貯水槽の跡とあわせて、消えたナバテア人の文明を今に伝えています（基準 iii）。";

const ICONS: Record<string, string> = {
  今日: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  サーフィン: "M7 3h10v18H7zM3 7v10M21 7v10",
  地図: "M12 21s7-6.5 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12zM12 11.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
  図鑑: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  クイズ: "M8.500 9a3.500 3.500 0 1 1 5 3.200c-1 .5-1.500 1.200-1.500 2.300M12 18.500v.1",
  heart: "M12 20s-8-4.800-8-10.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8 2.500C20 15.200 12 20 12 20z",
  flag: "M6 21V4h11l-2.500 4L17 12H6",
  prev: "M15 5l-7 7 7 7",
};
const Icon = ({ n, fill }: { n: string; fill?: boolean }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill={fill ? "currentColor" : "none"}
    stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d={ICONS[n]} /></svg>
);
const Tabs = ({ now }: { now: string }) => (
  <nav className="tabs" aria-label="画面の切り替え">
    {["今日", "サーフィン", "地図", "図鑑", "クイズ"].map((t) => (
      <span key={t} className={t === now ? "on" : ""}><Icon n={t} />{t}</span>
    ))}
  </nav>
);
function Marks() {
  const [on, set] = useState({ heart: false, flag: false });
  return (
    <div className="marks">
      <button aria-pressed={on.heart} onClick={() => set({ ...on, heart: !on.heart })}><Icon n="heart" fill={on.heart} />お気に入り</button>
      <button aria-pressed={on.flag} onClick={() => set({ ...on, flag: !on.flag })}><Icon n="flag" fill={on.flag} />行きたい</button>
    </div>
  );
}
const Credit = ({ s }: { s: Sample }) => (
  <p className="credit"><a href={s.photo.page} target="_blank" rel="noreferrer">写真: {s.photo.author}</a>{" / "}
    {s.photo.licenseUrl ? <a href={s.photo.licenseUrl} target="_blank" rel="noreferrer">{s.photo.license}</a> : s.photo.license}</p>
);
const Tags = ({ s }: { s: Sample }) => <div className="tags">{s.tags.map((t) => <button key={t}>{t}</button>)}</div>;
const Img = ({ s, eager }: { s: Sample; eager?: boolean }) => (
  <img src={s.photo.url} width={s.photo.w} height={s.photo.h} alt={s.nameJa} loading={eager ? "eager" : "lazy"}
    style={{ objectPosition: s.focus }} />
);
const DateBar = () => (
  <div className="date"><button aria-label="前の日"><Icon n="prev" /></button><span>12月30日 水曜日</span></div>
);
const Article = () => (
  <>
    <div className="body">{SUMMARY.map((p) => <p key={p}>{p}</p>)}</div>
    <h2>なぜ世界遺産なのか</h2>
    <div className="body"><p>{WHY}</p></div>
    <h2>ここから、つながる</h2>
    <Tags s={petra} />
    <a className="next"><Img s={goreme} /><span><b>{goreme.nameJa}</b>こちらは、岩を彫って教会や地下の街をつくった。</span></a>
    <Credit s={goreme} />
  </>
);

const TodayA = () => (
  <div className="screen a today"><div className="scroll">
    <header className="hero"><Img s={petra} eager /><DateBar />
      <div className="over"><h1>{petra.nameJa}</h1><p className="meta">{meta(petra)}</p><p className="hook">{petra.hook}</p></div>
    </header>
    <div className="sheet"><Marks /><Article /><Credit s={petra} /></div>
  </div><Tabs now="今日" /></div>
);
const SurfA = () => (
  <div className="screen a surf"><div className="scroll">
    {surf.map((s, i) => (
      <section key={s.id}><Img s={s} eager={i < 3} />
        <div className="over"><p className="hook">{s.hook}</p><h1>{s.nameJa}</h1><p className="meta">{meta(s)}</p>
          <Tags s={s} /><Credit s={s} /></div>
        <Marks />
      </section>
    ))}
  </div><Tabs now="サーフィン" /></div>
);
const hue = (s: Sample) => ({ "--h": s.hue }) as React.CSSProperties;
const TodayB = () => (
  <div className="screen b today" style={hue(petra)}><div className="scroll">
    <DateBar />
    <header><h1>{petra.nameJa}</h1><p className="meta">{meta(petra)}</p></header>
    <Img s={petra} eager /><Credit s={petra} />
    <div className="sheet"><p className="hook">{petra.hook}</p><Article /><Marks /></div>
  </div><Tabs now="今日" /></div>
);
const SurfB = () => (
  <div className="screen b surf"><div className="scroll">
    {surf.map((s, i) => (
      <section key={s.id} style={hue(s)}><Img s={s} eager={i < 3} /><Credit s={s} />
        <div className="words"><p className="hook">{s.hook}</p><h1>{s.nameJa}</h1><p className="meta">{meta(s)}</p></div>
        <Tags s={s} /><Marks />
      </section>
    ))}
  </div><Tabs now="サーフィン" /></div>
);

function Compare() {
  const [screen, setScreen] = useState("today");
  const [theme, setTheme] = useState("light");
  const Pick = ({ v, now, set, children }: { v: string; now: string; set: (v: string) => void; children: string }) => (
    <button aria-pressed={v === now} onClick={() => set(v)}>{children}</button>
  );
  return (
    <div className="compare">
      <div className="bar">
        <div><Pick v="today" now={screen} set={setScreen}>今日</Pick><Pick v="surf" now={screen} set={setScreen}>サーフィン</Pick></div>
        <div><Pick v="light" now={theme} set={setTheme}>明るい表示</Pick><Pick v="dark" now={theme} set={setTheme}>暗い表示</Pick></div>
      </div>
      <div className="phones">
        {[["a", "A案 写真に入り込む"], ["b", "B案 写真と一言を読む"]].map(([v, name]) => (
          <figure key={v}><figcaption>{name}</figcaption>
            <iframe title={name} src={`?v=${v}&s=${screen}&theme=${theme}`} /></figure>
        ))}
      </div>
    </div>
  );
}

const q = new URLSearchParams(location.search);
document.documentElement.style.colorScheme = q.get("theme") ?? "light dark";
const screens: Record<string, () => React.JSX.Element> = { "a-today": TodayA, "a-surf": SurfA, "b-today": TodayB, "b-surf": SurfB };
const Page = screens[`${q.get("v")}-${q.get("s")}`] ?? Compare;
createRoot(document.getElementById("root")!).render(<Page />);
