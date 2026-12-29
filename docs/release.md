# 公開と復旧

[README](../README.md) · [開発ガイド](development.md)

利用者に案内するURLは **[ChatGPT Sites](https://kyuyo-study.crcrccr3.chatgpt.site/)** です。GitHubの `main` 更新で[自動チェック](../.github/workflows/tests.yml)とRailwayへの自動デプロイが動きます。Sitesへの公開は別途行います。文書だけの変更ならアプリの再公開は不要です。

## アプリや教材を公開する

1. 対象コミットで `npm ci`、`npm run check`、`npm audit --audit-level=high` を実行します。`npm run preview` で動作を確認します。
2. 既存のSitesプロジェクトに対象版のソースと教材を反映します。Sites側の `.openai/hosting.json` は維持し、`npm ci` と `npm run build` を実行します。
3. `dist/` を配信対象にして、同じURL・公開範囲で保存し、公開します。URLが変わると利用者の記録は引き継がれません。

## 公開後の確認

テスト用のブラウザで次の操作を確認します。

- 基礎の最初の5問を開ける。実務を中断し、同じ設問から再開できる。
- Safariの「ホーム画面に追加」で顔が表示される。表示されない場合は[標準パス](https://kyuyo-study.crcrccr3.chatgpt.site/apple-touch-icon.png)で180×180のPNGが返るか確認する。
- 「記録」に「オフライン利用可」と出たら通信を切り、再起動して採点できる。通信を戻し、[バックアップの保存と復元](guide.md)を試す。

## 不具合が出たら

問題が起きた公開先で、直前の動作確認済みの版を同じURLに戻します。保存形式や教材IDに互換性がない場合は、最新の記録を読める修正版を優先します。GitHubには履歴を残して修正を反映します。
