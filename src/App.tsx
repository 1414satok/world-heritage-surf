import { useEffect, useState } from "react";

const TABS = [
  { id: "zukan", label: "図鑑" },
  { id: "map", label: "地図" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const fromHash = (): TabId => (location.hash === "#/map" ? "map" : "zukan");

export function App() {
  const [tab, setTab] = useState<TabId>(fromHash);
  useEffect(() => {
    const onHash = () => setTab(fromHash());
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);

  return (
    <>
      <main>
        <h1>{TABS.find((t) => t.id === tab)!.label}</h1>
        <p>データを取り込むと、ここに表示されます。</p>
      </main>
      <nav aria-label="画面の切り替え">
        {TABS.map((t) => (
          <a key={t.id} href={`#/${t.id}`} aria-current={t.id === tab ? "page" : undefined}>{t.label}</a>
        ))}
      </nav>
    </>
  );
}
