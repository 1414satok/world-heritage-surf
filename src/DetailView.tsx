import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { BASIS, CATEGORY, CRITERIA, loadDetail, place, REGION, type Data, type Detail, type Site } from "./data";
import { Icon, Shape } from "./icons";
import { closeSite, restoreFocus } from "./route";
import { loadPlaces, type Place } from "./places";
import { Article, Credit, HeroPhoto, Marks, metaOf, Themes } from "./SiteParts";
import { markSeen } from "./store";

const MiniMap = lazy(() => import("./MiniMap"));

const HOSTS: Record<string, string> = { "whc.unesco.org": "UNESCO World Heritage Centre", "online.bunka.go.jp": "文化庁 文化遺産オンライン", "www.mlit.go.jp": "国土交通省 多言語解説文データベース", "www.env.go.jp": "環境省", "www.rinya.maff.go.jp": "林野庁",
  "www.city.kyoto.lg.jp": "京都市", "www.kiyomizudera.or.jp": "清水寺", "www.miyajima.or.jp": "宮島観光協会", "www.pref.aomori.lg.jp": "青森県", "www.pref.shimane.lg.jp": "島根県", "www.chusonji.or.jp": "中尊寺", "www.pref.yamanashi.jp": "山梨県",
  "www.cas.go.jp": "内閣官房", "www.city.nagasaki.lg.jp": "長崎市", "okinoshima-heritage.jp": "「神宿る島」宗像・沖ノ島と関連遺産群 公式パンフレット", "www.city.sakai.lg.jp": "堺市", "www.city.hiroshima.lg.jp": "広島市", "www.mext.go.jp": "文部科学省",
  "www.pref.wakayama.lg.jp": "和歌山県", "100m2.shiretoko.or.jp": "しれとこ100平方メートル運動", "ryukyushimpo.jp": "琉球新報", "bunshun.jp": "文春オンライン", "www.kobe-np.co.jp": "神戸新聞", "www.pbs.org": "PBS NOVA",
  "www.nps.gov": "アメリカ国立公園局", "home.nps.gov": "アメリカ国立公園局", "www.nasa.gov": "NASA", "science.nasa.gov": "NASA", "www.nationalgeographic.com": "National Geographic", "www.smithsonianmag.com": "Smithsonian Magazine", "naturalhistory.si.edu": "スミソニアン国立自然史博物館", "3d.si.edu": "スミソニアン協会", "www.metmuseum.org": "メトロポリタン美術館", "www.britishmuseum.org": "大英博物館", "idp.bl.uk": "国際敦煌プロジェクト（大英図書館）", "www.english-heritage.org.uk": "English Heritage", "smarthistory.org": "Smarthistory", "www.worldhistory.org": "World History Encyclopedia", "artsandculture.google.com": "Google Arts & Culture", "www.nature.com": "Nature", "media.nature.com": "Nature", "link.springer.com": "Springer（論文）", "pmc.ncbi.nlm.nih.gov": "PubMed Central（論文）", "www.cambridge.org": "Cambridge University Press（論文）", "tc.copernicus.org": "The Cryosphere（論文）", "ich.unesco.org": "UNESCO 無形文化遺産", "media.unesco.org": "UNESCO", "iugs-geoheritage.org": "国際地質科学連合 地質遺産", "www.iucn.org": "IUCN（国際自然保護連合）", "www.worldwildlife.org": "WWF", "www.hrw.org": "Human Rights Watch", "thecitizen.co.tz": "The Citizen（タンザニア）", "news.mongabay.com": "Mongabay", "egymonuments.gov.eg": "エジプト観光・考古省", "aeraweb.org": "Ancient Egypt Research Associates", "www.bunka.go.jp": "文化庁", "www.mofa.go.jp": "外務省", "www.pref.niigata.lg.jp": "新潟県", "www.city.sado.niigata.jp": "佐渡市", "kumanichi.com": "熊本日日新聞（共同通信）", "jomon-japan.jp": "北海道・北東北の縄文遺跡群 公式サイト", "sannaimaruyama.pref.aomori.jp": "三内丸山遺跡センター", "asuka-fujiwara.jp": "世界遺産「飛鳥・藤原」登録推進協議会", "www.city.kashihara.nara.jp": "橿原市", "sitereports.nabunken.go.jp": "奈良文化財研究所 全国文化財総覧", "www.yamagata-u.ac.jp": "山形大学", "uluru.gov.au": "ウルル＝カタ・ジュタ国立公園", "www.dcceew.gov.au": "オーストラリア政府", "www.gbrmpa.gov.au": "グレートバリアリーフ海洋公園局", "elibrary.gbrmpa.gov.au": "グレートバリアリーフ海洋公園局", "www.sydneyoperahouse.com": "シドニー・オペラハウス", "www.koelner-dom.de": "ケルン大聖堂", "parkguell.barcelona": "グエル公園", "sagradafamilia.org": "サグラダ・ファミリア", "www.casabatllo.es": "カサ・バトリョ", "www.gaudicoloniaguell.org": "コロニア・グエル", "tajmahal.gov.in": "タージ・マハル公式サイト", "visitpetra.jo": "ペトラ公式サイト", "np-plitvicka-jezera.hr": "プリトヴィツェ湖群国立公園", "archeologie.culture.gouv.fr": "フランス文化省", "lascaux.fr": "ラスコー国際洞窟壁画センター", "news.cnrs.fr": "フランス国立科学研究センター", "abbaye-mont-saint-michel.monuments-nationaux.fr": "モン・サン・ミシェル修道院", "www.abbaye-mont-saint-michel.fr": "モン・サン・ミシェル修道院", "alhambra-patronato.es": "アルハンブラ管理局", "www.alhambra-patronato.es": "アルハンブラ管理局", "ingv.it": "イタリア国立地球物理学火山学研究所", "www.protezionecivile.gov.it": "イタリア市民保護局", "argentina.gob.ar": "アルゼンチン政府", "royal.khs.go.kr": "韓国 国家遺産庁", "english.visitkorea.or.kr": "韓国観光公社", "nzhistory.govt.nz": "New Zealand History（政府）", "www.doc.govt.nz": "ニュージーランド環境保全省", "royalsociety.org": "王立協会", "www.guinnessworldrecords.com": "Guinness World Records", "eng.geus.dk": "デンマーク・グリーンランド地質調査所", "archaeology.org": "Archaeology Magazine" };
const sourceName = (u: string) => { const w = /^https:\/\/(ja|en)\.wikipedia\.org\/wiki\/(.+)$/.exec(u);
  return w ? `${w[1] === "ja" ? "日本語版" : "英語版"}Wikipedia「${decodeURIComponent(w[2]).replace(/_/g, " ")}」` : HOSTS[new URL(u).hostname] ?? new URL(u).hostname; };

export function DetailView({ s, data, onTag }: { s: Site; data: Data; onTag: (tag: number) => void }) {
  const box = useRef<HTMLDivElement>(null), mapAt = useRef<HTMLDivElement>(null);
  const [d, setD] = useState<Detail>(), [error, setError] = useState(false), [open, setOpen] = useState<string>(), [near, setNear] = useState(false), [places, setPlaces] = useState<Place[] | null>();
  const get = () => { setError(false); loadDetail(s.id).then(setD).catch(() => setError(true)); };
  useEffect(() => { let live = true; loadPlaces().then((m) => { if (live) setPlaces(m.get(s.id) ?? null); }).catch(() => { if (live) setPlaces(null); }); return () => { live = false; }; }, [s.id]);
  useEffect(() => { get(); markSeen(s.id); box.current?.focus({ preventScroll: true }); }, [s.id]);
  useEffect(() => () => { setTimeout(restoreFocus); }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") closeSite(); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  useEffect(() => { const o = new IntersectionObserver((e) => { if (e[0].isIntersecting) setNear(true); }, { root: box.current, rootMargin: "300px" }); o.observe(mapAt.current!); return () => o.disconnect(); }, []);
  const where = place(s, data);
  return (
    <div className="detail" ref={box} role="dialog" aria-modal="true" aria-label={s.ja} tabIndex={-1}>
      <header className="hero">
        <HeroPhoto s={s} d={d} />
        <button className="back" aria-label="戻る" onClick={closeSite}><Icon n="back" size={28} /></button>
        <div className="over"><h1>{s.ja}</h1><p>{metaOf(s, data)}</p>{d?.content && <p className="hook">{d.content.hook}</p>}</div>
      </header>
      <div className="detail-body">
        <Marks id={s.id} />
        {error && <div className="notice"><p>詳しい情報を読み込めませんでした。</p><button className="main" onClick={get}>もう一度読み込む</button></div>}
        {d && <Article d={d} data={data} />}
        <Themes s={s} data={data} onTag={onTag} />

        <h2>登録基準</h2>
        <p className="hint">押すと意味が出ます。</p>
        <div className="chips crit">{s.cr.map((c) => <button key={c} aria-expanded={open === c} onClick={() => setOpen(open === c ? undefined : c)}>{c}{d?.criteriaAdded?.criterion === c && <small>補完</small>}</button>)}</div>
        {open && <div className="crit-text"><p className="read">{CRITERIA[open]}</p>
          {d?.criteriaAdded?.criterion === open && <p className="hint">UNESCOの公開データの一覧から抜けていたため補いました。根拠: {d.criteriaAdded.basis.map((b) => BASIS[b]).join("、")}</p>}</div>}

        <h2>基本情報</h2>
        <dl>
          <dt>英語名</dt><dd lang="en">{s.en}</dd>
          <dt>国</dt><dd>{where}</dd>
          <dt>地域</dt><dd>{s.r.map((r) => REGION[r]).join("、")}</dd>
          <dt>種別</dt><dd><Shape k={s.k} /> {CATEGORY[s.k]}{s.d && <strong className="danger">危機遺産</strong>}</dd>
          <dt>登録年</dt><dd>{s.y}年{!!d?.extensions.length && `（${d.extensions.join("年、")}年に拡張または変更）`}</dd>
        </dl>

        <h2>場所</h2>
        <div ref={mapAt}>{near && s.lat != null && places !== undefined ? <Suspense fallback={<div className="mini-box" />}><MiniMap s={s} places={places ?? undefined} /></Suspense> : <div className="mini-box" />}</div>
        {d?.locationNote && <p className="hint"><strong>代表地点</strong>: {d.locationNote.name}。この遺産は広い範囲に点在するため、構成資産の1つの位置を示しています。</p>}

        {d && <><h2>もっと調べる</h2>
          <ul className="links"><li><a href={d.links.unesco} target="_blank" rel="noreferrer">UNESCOのページ（英語）</a></li>
            {d.links.wikipediaJa && <li><a href={d.links.wikipediaJa} target="_blank" rel="noreferrer">日本語版Wikipedia</a></li>}</ul></>}
        {d?.content && <><h2>解説の出典</h2><ul className="sources">{d.content.sources.map((u) => <li key={u}><a href={u} target="_blank" rel="noreferrer">{sourceName(u)}</a></li>)}</ul></>}
        <Credit d={d} />
        <p className="credit">遺産のデータ: UNESCO（<a href="https://creativecommons.org/licenses/by-sa/4.0/deed.ja" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>）を加工。</p>
      </div>
    </div>
  );
}
