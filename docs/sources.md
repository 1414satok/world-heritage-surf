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
- 値が空の件数: `iso_codes` 1、`coordinates` 2、`criteria_txt` 17、`short_description_en` 1。手順3で中身を見て扱いを決める（勝手に補わない）
- 日本語の項目はない（英、仏、西、露、アラビア、中国語）
- 写真と動画のURL（`main_image_url`、`images_urls`、`main_video_url`、`videos_urls`）が含まれるが、**使わない**

使う見込みの列: `id_no`、`name_en`、`states_names`、`iso_codes`、`region`、`category`、`criteria_txt`、`date_inscribed`、`secondary_dates`、`danger`、`danger_list`、`geo_point_2d`、`coordinates`、`components_list`。解説を書くときの資料: `short_description_en`、`justification_en`。

## Wikimedia

User-Agentは `world-heritage-surf/0.1 (+https://github.com/1414satok)`。2026-12-30に見本用の数件だけ取得した。全件の取得は手順4で行う。

| 出典 | 使い方 | ライセンス |
|---|---|---|
| Wikidata（SPARQL、P757で結合） | 日本語名、記事へのリンク、代表画像の候補 | CC0 |
| 日本語版Wikipedia（公式API） | 解説を書くときの資料。文は写さない | CC BY-SA 4.0 |
| Wikimedia Commons（imageinfo / extmetadata） | 写真のURL、作者、ライセンス | 1枚ごとに異なる |
