import { Sheet } from "./Sheet";
const A = ({ h, children }: { h: string; children: string }) => <a href={h} target="_blank" rel="noreferrer">{children}</a>;
export function AboutSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title="出典とライセンス" onClose={onClose}>
      <p>個人が学習のために作った非公式のアプリです。UNESCOや世界遺産検定とは関係ありません。</p>
      <h3>遺産のデータ</h3>
      <p>UNESCO「<A h="https://data.unesco.org/explore/dataset/whc001/">World Heritage List</A>」（<A h="https://creativecommons.org/licenses/by-sa/4.0/deed.ja">CC BY-SA 4.0</A>）を加工して使っています。項目を選び、日本語名と写真を加え、元のデータから抜けていた登録基準(vi)を補いました。UNESCOがこの変更を承認したものではありません。</p>
      <p>加工後のデータも CC BY-SA 4.0 です。国名や所属はUNESCOの記載に従っています。</p>
      <h3>日本語名と記事へのリンク</h3>
      <p><A h="https://ja.wikipedia.org/wiki/世界遺産の一覧">日本語版Wikipediaの「世界遺産の一覧」</A>の執筆者（<A h="https://creativecommons.org/licenses/by-sa/4.0/deed.ja">CC BY-SA 4.0</A>）、<A h="https://www.wikidata.org/">Wikidata</A>（<A h="https://creativecommons.org/publicdomain/zero/1.0/deed.ja">CC0</A>）</p>
      <p>地図の地点の一部は、<A h="https://fr.wikipedia.org/wiki/Sites_funéraires_et_mémoriels_de_la_Première_Guerre_mondiale_(Front_Ouest)">フランス語版Wikipediaの西部戦線の一覧</A>の執筆者（<A h="https://creativecommons.org/licenses/by-sa/4.0/deed.ja">CC BY-SA 4.0</A>）、地点の町や州の名前は<A h="https://www.naturalearthdata.com/">Natural Earth</A>（パブリックドメイン）</p>
      <h3>写真</h3>
      <p><A h="https://commons.wikimedia.org/">Wikimedia Commons</A>の写真です。ライセンスは1枚ごとに違います。作者とライセンスは、各遺産の詳細の下にあります。画面に合わせて切り取ったり、ぼかした背景を加えたりして表示しています。</p>
      <h3>地図</h3>
      <p><A h="https://openfreemap.org/">OpenFreeMap</A>、<A h="https://www.openmaptiles.org/">© OpenMapTiles</A>、データは<A h="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</A>。暗い表示では配色を変えています。国境の表示は地図の提供元によるものです。</p>
      <h3>プログラム</h3>
      <p>このアプリのコードはMITライセンスです。使っているソフトウェアの著作権表示は<A h={import.meta.env.BASE_URL + "licenses.txt"}>こちら</A>にあります。</p>
      <h3>端末に保存するもの</h3>
      <p>お気に入りなどの記録と、見た写真（最大150MB）は、この端末の中だけに保存します。写真と地図を表示するときは、WikimediaとOpenFreeMapに通信します。</p>
    </Sheet>
  );
}
