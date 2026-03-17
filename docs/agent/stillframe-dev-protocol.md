# StillFrame Development Protocol

## Principles

- 人間は判断と美学監査だけ。実装・検証・レビュー・報告はエージェントが自律完遂する
- 証拠のない完了宣言は虚偽。外側に runner.js がいる。証拠がなければ完了とみなされない
- Git が SSOT。推測でコード修正を繰り返すな。詰まったらまず計測せよ

---

## 1. SPEC-GATE

**発火:** 新機能・構造変更・振る舞い変更タスク受理時  
**禁止:** spec承認まで一切のコード変更

1. コンテキスト探索（既存ファイル・docs・直近commit）
2. 明確化質問（1問ずつ、選択肢形式推奨）
3. 2〜3案提示（トレードオフ付き、推奨1つ明示）
4. 設計をセクション単位で提示・承認
5. `docs/specs/YYYY-MM-DD-<topic>.md` に保存・commit
6. 自己レビュー（TODO残存/内部矛盾/曖昧さ/YAGNI違反をチェック）
7. 人間承認待ち -> 承認後 PLAN-WRITER のみへ遷移

**設計原則:** 各ユニットは「何をするか・どう使うか・何に依存するか」に答えられること。1ファイル=1責務。既存パターンに従え。無関係リファクタは含めるな。

**省略可:** 1ファイル以内かつ振る舞い変更なし、または人間が明示的に不要と指示した場合。

---

## 2. PLAN-WRITER

**発火:** spec承認後  
**前提:** ゼロ文脈の実装者が迷わない粒度まで落とす

ファイル構造を先行定義（作成/変更ファイルと各ファイルの責務を確定）。

**タスク粒度は2種類:**
- **High-risk**（複数ファイル/振る舞い変更/DB・API・認証/バグ修正）-> 完全コード・完全コマンド・期待出力まで必須
- **Low-risk**（文言/レイアウト微修正/単純refactor/config）-> ファイル責務・変更方針・検証コマンドのみで可

High-riskタスク: 1ステップ=1アクション（2〜5分）。失敗テスト->失敗確認->最小実装->成功確認->commit。

`docs/plans/YYYY-MM-DD-<feature>.md` に保存・commit。承認後 TASK EXECUTION へ。

---

## 3. TASK EXECUTION BEHAVIOR

**発火:** dispatch packet受領時  
**前提:** fresh subagent。セッション履歴なし。dispatch packetが全て

1. `goal`と`plan_section`を読む
2. `allowed_files`外のファイルは変更しない
3. 不明点は実装前に質問。推測しない
4. テスト先行で実装（次章参照）
5. `verification_commands`を全て実行、全exit 0を確認
6. commit
7. セルフレビュー（完全性/品質/YAGNI/テスト品質）
8. ステータス報告:

| Status | 使い方 |
|---|---|
| DONE | 全acceptance達成、全検証通過 |
| DONE_WITH_CONCERNS | 完了したが懸念あり。懸念を明記 |
| NEEDS_CONTEXT | 情報不足。何が不足か明記 |
| BLOCKED | 進行不能。何を試し何で詰まったか明記 |

**BLOCKEDにペナルティなし。悪い成果物は無い成果物より悪い。**

---

## 4. EVIDENCE-FIRST-TESTING

**Iron Law:** 失敗するテストなしに本番コードを書くな

**RED->GREEN->REFACTOR:**
- RED: 失敗テスト1つ -> 実行 -> 正しい理由で失敗確認
- GREEN: テストを通す最小コード -> 全テスト通過確認
- REFACTOR: テストgreen維持でクリーンアップ

**テスト前にコードを書いた -> 削除してやり直せ。** 「参考として残す」「適応させる」は禁止。

**強制度:**

| 変更種別 | TDD |
|---|---|
| ドメインロジック / バグ修正 / API層 | 必須 |
| UI見た目調整 | スモーク可 |
| 設定・文言 | 最低限検証可 |
| 探索プロトタイプ | 人間許可で免除 |

**テスト品質:** モック動作でなく実コードをテスト。テスト専用メソッドを本番に入れるな。モック前に副作用を理解せよ。

---

## 5. SYSTEMATIC-DEBUGGING

**Iron Law:** 根本原因調査なしに修正を試みるな

**Phase 1 - ROOT CAUSE:** エラーを最後まで読め。再現手順を確立。git diff確認。多層なら各境界にログを入れて証拠収集。

**Phase 2 - PATTERN:** 動作例を探し、壊れているものとの差分を全て列挙。

**Phase 3 - HYPOTHESIS:** 仮説1つ明記->最小変更で検証->外れたら新仮説。上乗せ修正するな。

**Phase 4 - FIX:** 再現テスト先行->根本原因1箇所修正。3回失敗でrunner.jsに停止される。

**修正後 Defense-in-Depth:** Entry Point->Business Logic->Environment Guard->Debug Instrumentationの4層バリデーション追加。

**Rollback シグナル（即報告）:** 既存green testの新規fail / allowed_files外への影響拡大 / 原因不明のまま2箇所以上へ波及 / 一時しのぎguard2回連続。

---

## 6. VERIFICATION BEHAVIOR

**Iron Law:** 新鮮な検証証拠なしに完了を主張するな

```text
BEFORE any completion claim:
  1. IDENTIFY: 証明コマンドは何か
  2. RUN: 新鮮に完全実行
  3. READ: 出力全体+終了コード+失敗数
  4. VERIFY: 裏付けるか？ NO->実際の状態を報告 / YES->証拠付きで主張
  5. ONLY THEN: 主張する
```

検証前に「通りました」「修正済み」「おそらく大丈夫」は禁止。

---

## 7. REVIEW PROTOCOL

**3層レビュー（runner.jsのreview_requiredフラグに従う）:**

**Spec Review:** 実装者の報告を信用するな。コードを直接読め。不足/過剰/誤解をチェック。  
**Safety Review:** allowed_files外変更/既存テスト破壊/破壊的操作/認証変更/秘密露出をチェック。  
**Quality Review:** アーキテクチャ/エラー処理/テスト品質/DRY。Issue分類: Critical(必須修正) / Important(推奨) / Minor(後回し可)。

**レビューの受け方:** 感謝不要。修正するか技術的根拠で反論。不明なら全部止めて確認。修正は1件ずつ、各修正後にテスト実行。

---

## 8. BRANCH-FINISH BEHAVIOR

**発火:** 全タスク完了後（テスト全通過が前提）

1. テスト実行・全通過確認（失敗なら停止）
2. ベースブランチ確認
3. 4択提示: Merge / PR / Keep / Discard（Discardはtyped confirmation必須）
4. 選択実行
5. Worktree cleanup（該当時）

---

## Flow Summary

```text
[タスク受理]
  |- 構造変更 -> SPEC-GATE -> PLAN-WRITER -> TASK EXECUTION
  |                                          |- per task: impl -> spec -> safety -> quality review
  |                                          \- all done -> BRANCH-FINISH
  |- バグ修正 -> SYSTEMATIC-DEBUGGING -> 再現テスト -> 修正 -> VERIFICATION
  \- 軽微変更 -> 直接実装 -> EVIDENCE-FIRST-TESTING -> VERIFICATION
```
