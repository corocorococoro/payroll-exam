# 開発ガイド

[起動方法](../README.md) · [教材の更新](content.md) · [公開と復旧](release.md)

Vue 3・TypeScript・Viteで構成した静的アプリです。Node.jsは22.14以上の22系を使います。環境変数やサーバー側のDB設定は不要です。

## 変更箇所を探す

| 目的 | ファイル |
| --- | --- |
| 画面遷移・学習再開 | [App.vue](../src/App.vue)・[Home.vue](../src/Home.vue) |
| 教材の読み込み・表示 | [catalog.ts](../src/catalog.ts)・[QuestionBody.vue](../src/QuestionBody.vue) |
| 解答・復習・総合実技 | [study.ts](../src/study.ts) |
| 模試の時間・採点・失点順の集計 | [Exam.vue](../src/Exam.vue)・[exam.ts](../src/exam.ts) |
| 自動保存・バックアップ | [storage.ts](../src/storage.ts)・[Record.vue](../src/Record.vue) |
| ホーム画面とオフライン | [HTML](../index.html)・[マニフェスト](../public/manifest.webmanifest)・[登録処理](../src/offline.ts)・[配信ファイル生成](../scripts/offline.mjs) |

## 記録を守る

IndexedDBの保存先は `kyuyo-study` → `progress` → `payroll-2026-v2` です。起動時と復元時に `validProgress` が形式と教材IDを検証します。別タブから更新された場合は上書きを止めます。

- 単元内の出題順を変えると、中断中の記録を読み込めない場合があります。実務では演習IDと配列の位置から設問IDを作るため、並べ替えにも注意します。
- 採点の意味が変わるIDは再利用しません。互換性を壊す変更では保存キー、形式、復元処理、テストを合わせて見直し、元の記録を保全します。

## 検証する

`npm test` で[教材・採点・再開](../tests/learning.test.mjs)、[画面描画](../tests/render.test.mjs)、[アイコン](../tests/ios-icons.test.mjs)を確認します。`npm run check` はさらに型検査、本番ビルド、[配信ファイルと文書リンクの確認](../scripts/check-release.mjs)まで実行します。

オフライン動作は本番ビルドでのみ有効です。`npm run preview` で表示された localhost のURLを使います。
