import { useMemo } from "react";
import { CATEGORY, REGION, type Category, type Data } from "./data";
import { NO_FILTER, YEARS, type Filter, type Show } from "./filter";
import { Shape } from "./icons";
import { Sheet } from "./Sheet";

const SHOW: [Show, string][] = [["", "すべて"], ["unseen", "まだ見ていない"], ["seen", "見た"], ["fav", "お気に入り"], ["been", "行った"], ["want", "行きたい"]];
const CRIT = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];
const flip = <T,>(a: T[], v: T) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]);

export function FilterSheet({ data, value, set, count, onClose }: { data: Data; value: Filter; set: (f: Filter) => void; count: number; onClose: () => void }) {
  const countries = useMemo(() => {
    const n: Record<string, number> = {}; for (const s of data.sites) for (const c of s.c) n[c] = (n[c] ?? 0) + 1;
    const ja = new Intl.Collator("ja"); return Object.entries(data.countries).map(([c, [name]]) => ({ c, name, n: n[c] })).sort((a, b) => ja.compare(a.name, b.name));
  }, [data]);
  const years = Array.from({ length: YEARS.max - YEARS.min + 1 }, (_, i) => String(YEARS.max - i));
  const up = (p: Partial<Filter>) => set({ ...value, ...p });
  return (
    <Sheet title="絞り込み" onClose={onClose} footer={<>
      <button className="plain" onClick={() => set(NO_FILTER)}>すべて外す</button>
      <button className="main" onClick={onClose}>{count.toLocaleString()}件を見る</button></>}>
      <fieldset><legend>種別</legend><div className="chips">{(Object.keys(CATEGORY) as Category[]).map((k) => (
        <button key={k} aria-pressed={value.cat.includes(k)} onClick={() => up({ cat: flip(value.cat, k) })}><Shape k={k} />{CATEGORY[k]}</button>))}</div></fieldset>
      <fieldset><legend>自分の印</legend><div className="chips">{SHOW.map(([v, l]) => (
        <button key={v} aria-pressed={value.show === v} onClick={() => up({ show: v })}>{l}</button>))}</div></fieldset>
      <fieldset><legend>場所</legend>
        <label className="field">地域<select value={value.region} onChange={(e) => up({ region: e.target.value })}><option value="">すべて</option>{Object.entries(REGION).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label className="field">国<select value={value.country} onChange={(e) => up({ country: e.target.value })}><option value="">すべて</option>{countries.map((c) => <option key={c.c} value={c.c}>{c.name}（{c.n}）</option>)}</select></label>
      </fieldset>
      <fieldset><legend>つながり</legend><label className="field">テーマ<select value={value.tag} onChange={(e) => up({ tag: e.target.value })}><option value="">すべて</option>
        {[...new Set(data.tags.map((t) => t[0]))].map((a) => <optgroup key={a} label={a}>{data.tags.filter((t) => t[0] === a).map((t) => <option key={t[1]}>{t[1]}</option>)}</optgroup>)}</select></label></fieldset>
      <fieldset><legend>登録年</legend><div className="years">
        <select aria-label="登録年の始まり" value={value.from} onChange={(e) => up({ from: e.target.value })}><option value="">最初</option>{years.map((y) => <option key={y}>{y}</option>)}</select><span>から</span>
        <select aria-label="登録年の終わり" value={value.to} onChange={(e) => up({ to: e.target.value })}><option value="">最新</option>{years.map((y) => <option key={y}>{y}</option>)}</select></div></fieldset>
      <fieldset><legend>登録基準（選んだものをすべて満たす）</legend><div className="chips crit">{CRIT.map((c) => (
        <button key={c} aria-pressed={value.crit.includes(c)} onClick={() => up({ crit: flip(value.crit, c) })}>{c}</button>))}</div></fieldset>
      <fieldset><legend>危機遺産</legend><div className="chips"><button aria-pressed={value.danger} onClick={() => up({ danger: !value.danger })}>危機遺産だけ</button></div></fieldset>
    </Sheet>
  );
}
