# 世界遺産サーフィン

世界遺産を次々と見て知るための、個人用のWebアプリです。iPhoneのホーム画面に追加して使えます。

https://1414satok.github.io/world-heritage-surf/

個人が学習のために作った非公式のアプリで、UNESCOや世界遺産検定とは関係ありません。

## できること

- 図鑑: 世界遺産1,273件（2026年の世界遺産委員会後）を、名前や国で検索し、種別、登録基準、登録年などで絞り込む
- 地図: 全件をピンで表示する
- お気に入り、「行った」「行きたい」の印、見た件数の記録。記録は端末の中だけに保存し、書き出しと読み込みができる
- 一度開いたあとは、圏外でも図鑑と詳細が使える（写真は見たものだけ）

## ライセンス

**コード、データ、写真で条件が違います。**

| 対象 | 条件 |
|---|---|
| コード | [MIT](LICENSE) |
| データ（`data/`、`docs/criteria-vi.md`、アプリが配信する `data/*.json`、`mock/samples.json`） | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。詳しくは [data/LICENSE.md](data/LICENSE.md) |
| 写真 | 上の2つの対象外。Wikimedia Commonsの写真で、1枚ごとに条件が違う。作者とライセンスはアプリの詳細画面と `data/sites.json` にある。写真のファイルはこのリポジトリに含まない |

データはUNESCO「[World Heritage List](https://data.unesco.org/explore/dataset/whc001/)」（CC BY-SA 4.0）を加工したものです。項目を選び、日本語版Wikipedia（CC BY-SA 4.0）とWikidata（CC0）から日本語名などを加え、元のデータから抜けていた登録基準(vi)を補いました。UNESCOがこの変更を承認したものではありません。経緯は [docs/sources.md](docs/sources.md) にあります。

地図は [OpenFreeMap](https://openfreemap.org/)、[© OpenMapTiles](https://www.openmaptiles.org/)、データは [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) です。

## 開発

Node.js 26で動かしています。

```sh
npm ci
npm run dev         # http://localhost:5173/world-heritage-surf/
npm run check:data  # データの検証
npm run build       # 本番用のビルド
```

`main` に入れると、GitHub ActionsがGitHub Pagesに公開します。`npm run build:data` にはUNESCOの元データ（`data/raw/`）が要ります。このリポジトリには含めていないので、[docs/sources.md](docs/sources.md) を見て取得してください。
