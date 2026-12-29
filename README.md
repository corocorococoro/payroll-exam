<img src="public/apple-touch-icon.png" alt="きゅーちゃん" width="96" align="right" />

# きゅーよ！

架空の社員の給与明細を読み、振込前の照合まで練習できる学習アプリです。給与計算実務能力検定2級向けの模試も受けられます。

**[きゅーよ！を開く](https://kyuyo-study.crcrccr3.chatgpt.site/)**　[スマホへの追加・記録の引っ越し](docs/guide.md)

ログインは不要です。初めてなら「学習をはじめる」から、5問で振込額が合っているか確かめてみましょう。

| コース | 全350問 | できること |
| --- | ---: | --- |
| [学ぶ](https://kyuyo-study.crcrccr3.chatgpt.site/#learn) | 160問 | 30単元で計算の根拠を学び、最後は数値を自分で入力 |
| [実務](https://kyuyo-study.crcrccr3.chatgpt.site/#lab) | 70問 | 基本16章、月次4ケース、総合実技で給与を締める練習 |
| [模試](https://kyuyo-study.crcrccr3.chatgpt.site/#exam) | 120問 | 全3回、各40問・120分。失点の多い単元から復習 |

**学習記録はこのブラウザに保存されます。** 機種変更の前に「記録」からバックアップを保存してください。

教材は2026年9月1日基準の非公式教材です。[受験回の基準日と出典](docs/content.md)をご確認ください。実際の給与計算や支払承認には使えません。

## 開発する

Node.js 22系の最新版で `npm ci` → `npm run dev` の順に実行します。テストと本番ビルドは `npm run check` でまとめて実行できます。

[開発ガイド](docs/development.md) · [教材の更新](docs/content.md) · [公開と復旧](docs/release.md)
