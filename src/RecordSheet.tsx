import { useRef, useState } from "react";
import { REGION, type Data } from "./data";
import { exportRecords, mergeRecords, parseRecords, useRecords } from "./store";
import { Sheet } from "./Sheet";

export function RecordSheet({ data, onClose, openAbout }: { data: Data; onClose: () => void; openAbout: () => void }) {
  const rec = useRecords(), input = useRef<HTMLInputElement>(null), [msg, setMsg] = useState("");
  const n = (m: "fav" | "been" | "want") => Object.keys(rec[m]).filter((id) => data.byId.has(Number(id))).length;
  async function save() {
    const name = `世界遺産サーフィンの記録-${new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" })}.json`;
    const file = new File([exportRecords()], name, { type: "application/json" });
    try {
      if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000); }
      setMsg("記録を書き出しました。");
    } catch (e) { if ((e as Error).name !== "AbortError") setMsg("書き出せませんでした。もう一度試してください。"); }
  }
  async function load(f?: File) {
    if (!f) return;
    try { const k = mergeRecords(parseRecords(await f.text())); setMsg(k ? `${k}件の印を追加しました。` : "新しい印はありませんでした。"); }
    catch { setMsg("読み込めませんでした。このアプリで書き出したファイルを選んでください。"); }
    if (input.current) input.current.value = "";
  }
  return (
    <Sheet title="記録" onClose={onClose}>
      <h3>見た遺産</h3>
      <ul className="regions">{Object.entries(REGION).map(([r, l]) => {
        const all = data.sites.filter((s) => s.r.includes(r)), seen = all.filter((s) => rec.seen[s.id]).length;
        return <li key={r}><span>{l}</span><span>{seen} / {all.length}</span><progress value={seen} max={all.length} aria-label={`${l}で見た件数`} /></li>; })}</ul>
      <p>複数の地域にまたがる遺産は、それぞれの地域で数えています。</p>
      <p>お気に入り {n("fav")}件、行った {n("been")}件、行きたい {n("want")}件</p>
      <h3>書き出しと読み込み</h3>
      <p>記録はこの端末の中だけにあります。機種変更の前や、ときどきの控えに書き出してください。読み込むと、今の記録に足されます。</p>
      <div className="chips"><button onClick={save}>書き出す</button><button onClick={() => input.current?.click()}>読み込む</button></div>
      <input ref={input} type="file" accept="application/json,.json" hidden onChange={(e) => load(e.target.files?.[0])} />
      <p role="status">{msg}</p>
      <h3>このアプリについて</h3>
      <div className="chips"><button onClick={openAbout}>出典とライセンス</button></div>
    </Sheet>
  );
}
