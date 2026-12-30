import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { loadData, type Data } from "./data";
import { AboutSheet } from "./AboutSheet";
import { DetailView } from "./DetailView";
import { applyFilter, NO_FILTER, type Filter } from "./filter";
import { FilterSheet } from "./FilterSheet";
import { Icon } from "./icons";
import { RecordSheet } from "./RecordSheet";
import { openTab, useRoute, type Tab } from "./route";
import { saveFailed, useRecords } from "./store";
import { applyUpdate, useUpdate } from "./update";
import { Zukan } from "./Zukan";

const MapView = lazy(() => import("./MapView"));
const TABS: [Tab, string][] = [["zukan", "図鑑"], ["map", "地図"]];

export function App() {
  const [data, setData] = useState<Data>(), [error, setError] = useState(false);
  const load = () => { setError(false); loadData().then(setData).catch(() => setError(true)); };
  useEffect(load, []);
  if (error) return <div className="start"><p>データを読み込めませんでした。</p><button className="main" onClick={load}>もう一度読み込む</button></div>;
  return data ? <Main data={data} /> : <div className="start"><p>読み込んでいます</p></div>;
}

function Main({ data }: { data: Data }) {
  const route = useRoute(), rec = useRecords();
  const [filter, setFilter] = useState<Filter>(NO_FILTER), [sheet, setSheet] = useState<"filter" | "records" | "about">(), update = useUpdate();
  const [mapUsed, setMapUsed] = useState(route.tab === "map");
  useEffect(() => { if (route.tab === "map") setMapUsed(true); }, [route.tab]);
  // 印で絞っていないときは、印を付けても一覧を作り直さない
  const marks = filter.show ? rec : null;
  const list = useMemo(() => applyFilter(data, filter, rec), [data, filter, marks]);
  const site = route.id != null ? data.byId.get(route.id) : undefined;
  return (
    <div className="app">
      <div className="app-main" inert={!!site}>
        <div className="panels">
          <div className={route.tab === "zukan" ? "tab" : "tab off"} inert={route.tab !== "zukan"}>
            <Zukan data={data} list={list} filter={filter} setFilter={setFilter} openFilter={() => setSheet("filter")} openRecords={() => setSheet("records")} /></div>
          {mapUsed && <div className={route.tab === "map" ? "tab" : "tab off"} inert={route.tab !== "map"}>
            <Suspense fallback={<p className="start">地図を読み込んでいます</p>}><MapView data={data} list={list} filter={filter} setFilter={setFilter} openFilter={() => setSheet("filter")} active={route.tab === "map"} /></Suspense></div>}
        </div>
        <nav className="tabs" aria-label="画面の切り替え">{TABS.map(([t, l]) => (
          <button key={t} aria-current={route.tab === t ? "page" : undefined} onClick={() => openTab(t)}><Icon n={t} />{l}</button>))}</nav>
      </div>
      {saveFailed() && <p className="save-error" role="alert">記録を保存できません。端末の空き容量や、プライベートブラウズを確かめてください。</p>}
      {sheet === "filter" && <FilterSheet data={data} value={filter} set={setFilter} count={list.length} onClose={() => setSheet(undefined)} />}
      {sheet === "records" && <RecordSheet data={data} openAbout={() => setSheet("about")} onClose={() => setSheet(undefined)} />}
      {sheet === "about" && <AboutSheet onClose={() => setSheet(undefined)} />}
      {update && !site && !sheet && <div className="update" role="status"><span>新しい版があります</span><button className="main" onClick={applyUpdate}>更新する</button></div>}
      {site && <DetailView key={site.id} s={site} data={data} onTag={(tag) => { setFilter({ ...NO_FILTER, tag }); openTab("zukan"); }} />}
    </div>
  );
}
