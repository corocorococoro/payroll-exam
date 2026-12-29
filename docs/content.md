# 教材の基準と更新

[コース一覧](../README.md) · [開発ガイド](development.md)

## 受験前に確認すること

教材基準日は **2026年9月1日** です。[実施団体の2級案内](https://fos.or.jp/shikaku/pc2/)によると、2027年3月14日試験の法令基準日は **2027年1月1日** です。改正点は受験回の公式教材で確認してください。

税額表は[国税庁の令和8年分](https://www.nta.go.jp/publication/pamph/gensen/zeigakuhyo2026/data/all.pdf)の出題箇所と照合しました。協会けんぽ東京支部の料率表など、原本未照合の数値は設問の前提値です。AIでレビューした独自教材で、有資格者の監修は受けていません。

## 設問を編集する

| 内容 | ファイル | 守ること |
| --- | --- | --- |
| 基礎 | [単元](../src/data/learning-curriculum.json)・[設問](../src/data/question-bank.json) | 28の出題項目と各単元末の数値入力を維持する |
| 実務 | [基本](../src/data/payroll-path.json)・[月次と総合実技](../src/data/payroll-practice.json) | 判断前に訂正後の資料を見せない。総合実技は10問まとめて採点する |
| 模試 | [出題順・配点](../src/data/mock-exams.json)・[設問](../src/data/question-bank.json) | 通常練習と設問を分ける。各回は知識35問×2点、計算5問×6点、70点以上が合格目安 |
| 根拠 | [計算表](../src/data/reference-sheets-2026.json)・[参照資料](../src/data/official-sources.json) | 設問から該当する資料をたどれるようにする |

## 改訂時の確認

1. 公的資料で施行日、適用月、支給月を確認し、変更の根拠と確認日をコミットに残します。
2. 選択肢ごとに正誤を確認します。計算は税額表の行・列と端数処理を確認し、手取りからも逆算します。
3. 設問・正答・解説・資料・[検算テスト](../tests/learning.test.mjs)を一緒に更新します。年度変更時は [計算表の参照先](../src/catalog.ts)、画面と文書の基準日も確認します。
4. [中断中の記録への影響](development.md)を確認し、`npm run check` を実行します。
