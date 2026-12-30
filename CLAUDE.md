# 世界遺産サーフィン

世界遺産を気軽に次々と見て知るための、本人1人用の静的PWA。
迷ったら「開いてすぐ、見て楽しいか」で判断する。検定対策はその次。

手元の作業メモがある環境では、`CLAUDE.local.md`（Git管理外）を先に読む。

## 進め方

- 段階ごとに止まり、動くものを見せて確認を取ってから次へ進む
- 次は事前に本人の了承を得る: GitHubのリポジトリ作成、初回の公開、ghのインストール、有料または登録が必要なものの利用。GitHubへのログインは本人が行う
- コミットは意味のある単位で細かく。名前とGitHubの非公開用アドレスはこのリポジトリに設定済み。グローバル設定のアドレスは使わない

## 守ること

- リポジトリは公開している。Git管理外のファイルを追加しない。本名、実際のメールアドレス、Mac内のフォルダのパス、`data/raw/` の中身を、ファイルにもコミットにも入れない
- サーバー、ログイン、有料サービス、APIキーは使わない
- UNESCOの `/api/` とダウンロード用パスは robots.txt で禁止。自動取得せず、本人が書き出したファイルを使う
- UNESCOの写真は使わない（データに `main_image_url` などが入っているが、変換時に落とす）。写真はWikimedia Commonsから、作者、ライセンス、元ページを表示する。画像URLはAPIが返したものだけを使う
- Wikimediaへの通信は連絡先入りUser-Agent（本人のGitHubプロフィールURL）を付け、間隔を空ける。結果は `data/raw/` に保存し、取り直さない
- データの欠けや件数の差は勝手に補わず報告する。Wikidata P757の枝番（`1234-001`）を親の遺産と混同しない
- 国名や所属はUNESCOの記載に従う
- 解説は出典を読んでから自分の文で書く。写しや逐語訳をしない。確認できないことは書かない
- 検定テキストや過去問の文章は取り込まない。公式アプリに見える表現やロゴを使わない
- 更新で端末内の記録を消さない
- 本文16px以上、押せる場所44px以上、明暗両対応。390px幅とMacのブラウザで確認する
- GitHub Pagesの `/world-heritage-surf/` の下で動くようにする

## コマンド

- `npm run dev` 開発サーバー（http://localhost:5173/world-heritage-surf/ 、見本は末尾に `mock/`）
- `npm run build` 型検査と本番ビルド
- `npm run typecheck` 型検査だけ
- `node scripts/fetch-samples.mjs` → `node scripts/build-mock-data.mjs` 見本のデータを作り直す
- `npm run build:data` 保存済みの元データと `data/overrides.json` から `data/sites.json` を作り直す（足りない分だけ取得する）
- `npm run build:public` 配信用の `public/data/` を作る（`dev` と `build` の前に自動で動く）
- `node scripts/search-commons.mjs "検索語"` または `"Category:名前"` 代わりの写真を探す
- `npm run check:data` データ検証
- `npm run build:places` 地図の地点 `data/places.json` を作り直す（個別指定は `data/place-overrides.json`）
- `npm run build:today` 「今日」の予定 `data/today.json` を組み直す。**照合済みの解説を増やしたら必ず動かす**。今日から7日先までは変わらない
- `npm run check:content` 解説の字数と形式の検査
- `node scripts/fetch-sources.mjs <ID> ...` 解説の資料を `data/raw/sources/` に集める
- 写真の確認ページ: `npm run dev` のあと末尾に `review/`。保存先は `data/overrides.json`

## フォルダ構成

- `src/` アプリ本体（Vite + React + TypeScript）。`Today` 今日、`Surf` サーフィン、`Zukan` 図鑑、`MapView` 地図、`DetailView` 詳細、`store` 端末内の記録、`filter` 絞り込みと検索、`order` 似た遺産が続かない並び、`places` 地点とピンのまとめ
- `data/locations.json` 座標がない遺産の代表地点。`data/yomi.json` 検索用の読み
- `mock/` 見た目の2案。本番ビルドには入らない
- `scripts/` データの取得と変換
- `review/` 写真の確認ページ。開発中だけ使う
- `data/sites.json` 全件のデータ（生成物。手で直さず、`data/overrides.json` を直す）
- `data/content/<ID>.json` 解説。別の確認役が出典と照合したら `checked: true`
- `data/tags.json` つながりのタグ。`data/candidates.json` 先に解説を書く300件
- `data/photo-notes.json` 写真を目で見た結果
- `data/raw/` 取得した元データ。Git管理外
- `data/LICENSE.md` 公開データのライセンス。コードはMIT（`LICENSE`）、写真は1枚ごと
- `src/sw.js` 圏外用の保存。ビルド時に一覧を入れて `dist/sw.js` にする
- `.github/workflows/deploy.yml` `main` へのpushでGitHub Pagesに公開する
- `docs/` 出典の記録（[docs/sources.md](docs/sources.md)）と登録基準(vi)の補完の一覧
