import { useSyncExternalStore } from "react";
let waiting: ServiceWorker | null = null;
const subs = new Set<() => void>();
const set = (w: ServiceWorker | null) => { waiting = w; subs.forEach((f) => f()); };
export const useUpdate = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => !!waiting);
export const applyUpdate = () => waiting?.postMessage("update");

export function registerWorker() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const had = !!navigator.serviceWorker.controller; let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (had && !reloading) { reloading = true; location.reload(); } });
  addEventListener("load", async () => {
    try {
      const r = await navigator.serviceWorker.register(import.meta.env.BASE_URL + "sw.js", { updateViaCache: "none" });
      if (r.waiting && navigator.serviceWorker.controller) set(r.waiting);
      r.addEventListener("updatefound", () => { const w = r.installing; w?.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) set(w); }); });
      // ホーム画面のアプリは開きっぱなしになるので、戻ってきたときに新しい版を調べる
      document.addEventListener("visibilitychange", () => { if (!document.hidden) r.update().catch(() => {}); });
    } catch { /* 登録できなくても、通信があれば普通に使える */ }
  });
  navigator.storage?.persist?.().catch(() => {});
}
