import { useSyncExternalStore } from "react";
export type Tab = "today" | "surf" | "map" | "zukan";
export type Route = { tab: Tab; id?: number };
const parse = (): Route => {
  const m = /^#\/(today|surf|map|zukan)(?:\/(\d+))?$/.exec(location.hash);
  return m ? { tab: m[1] as Tab, id: m[2] ? Number(m[2]) : undefined } : { tab: "today" };
};
let current = parse();
const subs = new Set<() => void>();
const update = () => { current = parse(); subs.forEach((f) => f()); };
addEventListener("popstate", update); addEventListener("hashchange", update);
export const useRoute = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => current);
export const href = (r: Route) => `#/${r.tab}${r.id ? `/${r.id}` : ""}`;
let opener: HTMLElement | null = null;
/** 詳細を閉じたあと、開いたときに押したものへ戻す。 */
export const restoreFocus = () => { opener?.focus({ preventScroll: true }); opener = null; };
export function openSite(id: number) { opener = document.activeElement as HTMLElement | null; history.pushState({ opened: true }, "", href({ tab: current.tab, id })); update(); }
/** アプリ内で開いたなら1つ戻る。直接リンクで開いたなら一覧に置き換える。 */
export function closeSite() {
  if (history.state?.opened) history.back(); else { history.replaceState(null, "", href({ tab: current.tab })); update(); }
}
export function openTab(tab: Tab) { history.replaceState(null, "", href({ tab })); update(); }
