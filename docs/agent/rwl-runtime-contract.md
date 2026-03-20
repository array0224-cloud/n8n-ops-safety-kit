# RWL Runtime Contract — Triad Integration

## triad_review in TASK_RESULT.json

### Schema

```json
{
  "triad_review": {
    "contract": "PASS | WARN | FAIL",
    "regression": "PASS | WARN | FAIL",
    "safety": "PASS | WARN | FAIL",
    "reviewed_commit": "short SHA of the commit Breaker inspected",
    "reviewed_at": "ISO8601 timestamp",
    "report_path": "reports/triad/{task_id}_{date}.md"
  }
}
```

### Ship blocker logic (Phase 2 — implemented)

判定優先順位:

```
1. triad_review missing?
   → low-risk task? → warning + pass (low_risk_bypass)
   → else → BLOCKED (triad_review_missing)
2. triad_review == "legacy_skip"?
   → pass (triad_legacy_skip)
3. report_path exists?
   → not found → BLOCKED (triad_report_missing)
4. reviewed_commit == HEAD?
   → mismatch → BLOCKED (triad_review_stale)
5. any axis == FAIL?
   → BLOCKED (triad_review_fail_{axis})
6. pass (triad_ship_passed)
```

### Stale review detection

reviewed_commit と現在の branch HEAD を比較する。
一致しなければ stale review として再実施を要求する。

```
HEAD=$(git rev-parse --short HEAD)
if reviewed_commit != HEAD → stale, re-review required
```

### Low-risk task bypass

triad_review が無い場合でも、変更が以下の条件を**すべて**満たすなら低リスクとして通過（warning 記録）:

**Low-risk 条件（全て満たす）:**
- 拡張子が `.md`, `.txt`, `.json`, `.yml`, `.yaml` のみ、または `docs/` 配下のみ
- `.js`, `.ts`, `.py` ファイルを含まない
- `prompts/`, `circuits/`, `src/`, `lib/`, `app/`, `tools/`, `scripts/` 配下のファイルを含まない

**Low-risk ではない（triad_review 必須）:**
- `prompts/**` の変更 — 採点・コーチングの挙動に直接影響するため
- 実コード変更（.js, .ts, .py）
- `circuits/**`, `tools/**` 等の変更

### Legacy task handling

- triad_review 導入前のタスクは `"triad_review": "legacy_skip"` で暫定通過
- legacy_skip は EVENTS.jsonl に `event_type: triad_legacy_skip` として記録
- 週次棚卸しで legacy_skip 残存数を確認し、ゼロを目指す

## runner.js integration points

### Where triad gate runs

After `executeTask()` succeeds and `verifyAllowedFiles()` passes:

```
executeTask(task)           ← Builder
verifyAllowedFiles(...)     ← file scope check
checkTriadReview(task, changedFiles)  ← Triad gate (Phase 2)
  → blocked: quarantine + recordLesson
  → passed: markDone(task)
```

### Where Breaker runs (Phase 3 — not yet implemented)

```
─── FUTURE: invoke Breaker ──
  - 別 Claude invocation で Breaker prompt を実行
  - diff + acceptance_criteria を入力
  - triad_review 3軸を出力
  - reports/triad/{task_id}_{date}.md を書き出す
```

Phase 2 では triad_review はタスク JSON に手動で記載する。

### Blocker handling

Triad gate が blocked を返した場合:
- タスクを Quarantine に移動
- 理由を `.reason.txt` に記録
- EVENTS.jsonl に blocker event を記録
- recordLesson で失敗パターンに記録
- markDone() は呼ばない

### EVENTS.jsonl event_types

| event_type | When |
|---|---|
| `triad_review_missing` | triad_review が無く、low-risk でもない |
| `triad_review_low_risk_bypass` | triad_review 無しだが low-risk で通過 |
| `triad_legacy_skip` | legacy_skip で暫定通過 |
| `triad_report_missing` | report_path のファイルが存在しない |
| `triad_review_stale` | reviewed_commit と HEAD が不一致 |
| `triad_review_fail_contract` | contract = FAIL |
| `triad_review_fail_regression` | regression = FAIL |
| `triad_review_fail_safety` | safety = FAIL |
| `triad_ship_passed` | 全軸 PASS/WARN で ship 許可 |
| `triad_breaker_started` | (Phase 3) Breaker invocation 開始 |
| `triad_review_completed` | (Phase 3) Breaker が 3軸判定を返した |
