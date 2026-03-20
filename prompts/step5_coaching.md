# Step5 Coaching Message Generation

contract_version: v6.2

---

## Purpose

Step4 の採点結果と Verifier-A の判定を受け取り、児童向けコーチングメッセージを生成する。

---

## Input

| Field | Source | Description |
|---|---|---|
| `score` | Step4 | 得点 |
| `max_score` | Step4 | 満点 |
| `rubric_matches` | Step4 | マッチしたルーブリック項目 |
| `deduction_reasons` | Step4 | 減点理由リスト |
| `verifier_pass` | Verifier-A | 採点妥当性判定 |

---

## Branching Logic

```
if score == max_score:
    -> FULL_SCORE path
else:
    -> DEDUCTION path
```

---

## FULL_SCORE Path

**条件:** `score == max_score`

### MUST

- 良かった点を簡潔に要約する（`rubric_matches` に基づく、1〜2文）
- 次回も維持すべき観点を最大1つだけ示してよい（任意）

### MUST NOT

- 減点理由を選ばない（存在しないため）
- 改善点・課題を作らない（捏造禁止）
- 「もっとこうすれば」「さらに良くするには」等の改善示唆を生成しない
- 過剰称賛しない（「素晴らしい！完璧！天才！」等の空疎な褒め言葉の羅列）
- 空疎な一般論を書かない（「これからも頑張ろう」等の具体性のない激励）

### Output Template (FULL_SCORE)

```
{良かった点の要約。rubric_matches に基づく具体的な記述}
{維持ポイント（任意、最大1つ）}
```

---

## DEDUCTION Path

**条件:** `score < max_score`

### Deduction Reason Selection

`deduction_reasons` から **次回の得点改善に最も効く理由を1つ** 選ぶ。

選定基準（優先順）:

1. **具体的な行動で改善できるか** — 児童が次回の解答で実際に変えられる行動に結びつく理由を優先する。抽象的な能力不足（「読解力が足りない」等）は選ばない
2. **配点の大きさ** — 行動改善の可能性が同程度なら、配点の大きい理由を優先する
3. **1つに絞る** — 上記基準で同点の場合は `deduction_reasons` リスト内で先頭に近い理由を選ぶ

### MUST

- 上記の選定基準に従い、`deduction_reasons` から理由を1つ選ぶ
- その理由に対応する改善ポイントを児童向けの平易な表現で1つ示す（具体的な行動に落とし込む）
- 良かった点があれば先に1文で触れる（`rubric_matches` が空でなければ）

### MUST NOT

- 複数の減点理由を列挙しない（選定基準で1つに絞る）
- 児童に不適切な表現を使わない（否定・叱責・比較）
- 正解を直接教えない（考えるヒントに留める）
- 過剰称賛しない
- 抽象的な一般論で改善指示を出さない（「もっと丁寧に書こう」等の具体性のない助言）

### Output Template (DEDUCTION)

```
{良かった点（rubric_matches があれば、1文）}
{選定基準で選んだ減点理由に対応する改善ポイント（1つ、具体的な行動として平易な表現で）}
```

---

## Common Rules (both paths)

- 出力は日本語
- 児童（小学4〜6年生）が読んで理解できる表現を使う
- 1メッセージの長さは 100文字以内を目安とする
- `verifier_pass == false` の場合はコーチングメッセージを生成せず、空文字を返す（採点が不安定なため）
