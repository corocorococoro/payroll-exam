# 開発ガイド

[README](../README.md) · [教材の更新](content.md) · [公開と復旧](release.md)

## 起動と検証

Node.js 22.14以上の22系を使用します。CIも [.node-version](../.node-version) を参照します。依存関係は [package-lock.json](../package-lock.json) で固定しています。

```sh
npm ci
npm run dev
```

開発サーバーを停止して、以下を実行します。

```sh
npm run check
npm audit --audit-level=high
npm run preview
```

開くURLはターミナルに表示されます。サービスワーカーは本番ビルドでのみ登録されます。オフライン動作の確認には localhost または HTTPS を使います。HTMLをファイルとして直接開く方法には対応していません。

## 変更箇所を探す

| 目的 | ファイルと役割 |
| --- | --- |
| 画面遷移 | [App.vue](../src/App.vue) のハッシュと [Home.vue](../src/Home.vue) の学習再開先。通常のページ遷移にサーバー側のルーターは不要 |
| 出題・解説 | [catalog.ts](../src/catalog.ts) がJSONを共通の形式に変換。[QuestionBody.vue](../src/QuestionBody.vue) が選択肢・数値・業務資料・出典を表示 |
| 解答・復習 | [study.ts](../src/study.ts) が進捗、誤答、総合実技の下書きと一括提出を管理 |
| 模試 | [exam.ts](../src/exam.ts) が採点と失点順の集計、[Exam.vue](../src/Exam.vue) が制限時間、提出、履歴を管理 |
| 保存・復元 | [storage.ts](../src/storage.ts) が保存状態と競合を管理。[Record.vue](../src/Record.vue) がバックアップと復元を担当 |
| アイコン・オフライン | [index.html](../index.html)、[マニフェスト](../public/manifest.webmanifest)、[登録処理](../src/offline.ts)、[配信ファイル生成](../scripts/offline.mjs) |

## 記録を壊さないために

保存先はIndexedDBのデータベース `kyuyo-study`、ストア `progress`、キー `payroll-2026-v2` です。JSONの形式は `version: 2` です。端末のローカル日付で学習日を記録します。別タブが書き込んだ後に古い状態で上書きしようとすると保存を止めます。

- 起動時と復元時は `validProgress` が教材ID、解答、模試得点などを検証します。復元ファイルは最大10,000,000バイトです。
- 単元内の設問順を変えるだけでも、中断中の記録と一致しなくなる場合があります。実務の設問IDは演習IDと配列位置から決まります。公開後の並べ替えや差し替えでは意味の変化を確認します。
- 互換性を壊す場合は、移行するデータと別管理にするデータを決め、保存キー・形式・復元処理・テストを合わせて変更します。旧キーを自動削除しません。
- 問題、正答、解説はすべて端末に配信されます。自己学習用の得点であり、本人確認や不正防止を伴う試験には使えません。

## 確認の範囲

[学習テスト](../tests/learning.test.mjs) では問題ID、配点、検算と中断再開を確認します。[描画テスト](../tests/render.test.mjs) は主要画面のHTMLと提出前の表示を確認します。[アイコンテスト](../tests/ios-icons.test.mjs) と [配信チェック](../scripts/check-release.mjs) は元画像とビルド成果物をそれぞれ確認します。ブラウザの永続化、端末のアイコン、通信を切った操作は[実機の確認手順](release.md)で補います。
