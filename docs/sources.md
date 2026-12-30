# 出典の記録

## UNESCO World Heritage List（whc001）

| 項目 | 内容 |
|---|---|
| ページ | https://data.unesco.org/explore/dataset/whc001/ |
| 確認日 | 2026-12-30（本人がページで確認） |
| ライセンス | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 帰属表示 | UNESCO |
| 件数 | 1,273件 |
| 最終更新 | 2026-12-27 |
| 対象期間の終了日 | 2025-01-01と表示（下のとおり、中身は2026年の登録分を含む） |
| 取得方法 | 本人がブラウザでJSONを書き出し |
| ファイル | `data/raw/whc001.json`（24,701,839バイト、Git管理外） |
| SHA-256 | `9e44553e1ce1661c865dcf5402a659230fcbd227e4e36a974f2067017e0571e2` |

### 中身の確認（2026-12-30）

- 1,273件。`id_no` の重複なし。国コードは173種類
- 登録年が2026年のものは25件。最新の委員会の分が入っている
- 値が空の件数: `iso_codes` 1、`coordinates` 2、`criteria_txt` 17、`short_description_en` 1。下の「欠けと扱い」を参照
- 日本語の項目はない（英、仏、西、露、アラビア、中国語）
- 写真と動画のURL（`main_image_url`、`images_urls`、`main_video_url`、`videos_urls`）が含まれるが、**使わない**

使う見込みの列: `id_no`、`name_en`、`states_names`、`iso_codes`、`region`、`category`、`criteria_txt`、`date_inscribed`、`secondary_dates`、`danger`、`danger_list`、`geo_point_2d`、`coordinates`、`components_list`。解説を書くときの資料: `short_description_en`、`justification_en`。

### 欠けと扱い

- **登録基準(vi)が全件で抜けている。** `criteria_txt` と `cultural_criteria` のどちらにも1件もない。(vi)だけで登録された17件は空欄になっている
  - UNESCOの本文（`justification_en`）、Wikidata（P2614）、日本語版Wikipediaの一覧を照合した。258件は3つとも一致。1328は本文とWikidata、148、190、200、201、421、450、770、1719はWikidataと日本語版の一覧が一致。この267件に(vi)を加えた
  - 日本語版の一覧だけに(vi)がある3件（1398、1511、1714）には加えていない。本人がUNESCOのページで(vi)がないことを確認した（2026-12-30）。全件の根拠は [criteria-vi.md](criteria-vi.md)
- (vi)以外の登録基準は、UNESCOの列をそのまま使う。日本語版の一覧と食い違うものが14件ある（250、494、1130、1187、1194、1202、1328、1398、1422、1452、1477、1523、1545、1714）。解説を書くときに確かめる
- `iso_codes` が空: 148。`short_description_en` が空: 1809。補っていない
- `coordinates` が空: 868、1567。代表的な構成資産の位置を使った。場所と根拠は `data/locations.json`
- `geo_point_2d` は構成資産の平均の位置なので、最も近い実在の地点に置き換えた

## Wikimedia

User-Agentは `world-heritage-surf/0.1 (+https://github.com/1414satok)`。2026-12-30に全件を取得した。

| 出典 | 使い方 | ライセンス |
|---|---|---|
| Wikidata（SPARQL、P757で結合） | 日本語名、記事へのリンク、代表画像の候補 | CC0 |
| 日本語版Wikipedia（公式API） | 地域別の「世界遺産の一覧」から日本語名、写真の候補、登録基準の照合。記事は解説を書くときの資料とし、文は写さない | CC BY-SA 4.0 |
| 英語版Wikipedia（公式API） | 記事の代表画像（写真の候補） | CC BY-SA 4.0 |
| Wikimedia Commons（imageinfo / extmetadata） | 写真のURL、作者、ライセンス | 1枚ごとに異なる |

## 地図の地点（data/places.json）

`npm run build:places` で作る。構成資産を、端から端までが50km以内のまとまりに分け、30を超える遺産は距離を広げる。分け方と名前の個別指定は `data/place-overrides.json`。

| 出典 | 使い方 | ライセンス |
|---|---|---|
| UNESCO whc001 の `components_list` | 構成資産の名前と座標。868と1567を除く全件 | CC BY-SA 4.0 |
| Wikidata（P757とP625） | 868の構成資産の座標、構成資産の日本語名 | CC0 |
| フランス語版Wikipedia「Sites funéraires et mémoriels de la Première Guerre mondiale (Front Ouest)」 | 1567の構成資産の座標 | CC BY-SA 4.0 |
| [Natural Earth](https://www.naturalearthdata.com/) 1:10m（populated places、admin 1 states/provinces） | 地点に付ける町、州、県の日本語名 | パブリックドメイン |

### 元データの座標を直したもの

Wikidataの同じ資産の座標と突き合わせ、明らかな誤りだけを直した（`data/place-overrides.json` の `fix`、`skip`、`add`）。

- Wikidataの座標に替えた: 598-005（プロボタ修道院）、893-014（ラウラセアス州立公園）、1010-002（コール・ロリ）、1162-004（フレデフォートの採石場）
- 正しい値が確かでないため、地点作りに使わない: 208-005〜007（バーミヤン渓谷の東側。経度が約1度西にずれている）、368-028、368-031、368-035
- 元の一覧にないため、Wikidataの座標で足した: 430-008（アントニヌスの長城）
