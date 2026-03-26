# RWL Breaker (Monitor-Only) for n8n self-hosted

## What changed
- `executeCommand` removed from breaker workflow.
- Launchd heart (`~/stillframe/rwl-night/run.sh`) writes canonical monitoring input:
  - `~/.openclaw/workspace/.rwl/breaker_inputs.json`
- n8n now reads inputs and evaluates breaker logic only.

## Import (self-hosted)
1. Open `http://localhost:5678`
2. Workflows → Import from File
3. Select: `~/stillframe/reports/n8n/rwl_breaker_workflow.monitor_only.export.json`
4. Save and Activate

## Minimal permissions needed
- n8n process can read/write under `~/.openclaw/workspace/.rwl/`
- No shell execution required by workflow.

## Trigger usage
- Schedule trigger: every 5 minutes
- Webhook trigger: `POST /webhook/rwl`

## Webhook response schema
- Running: `{"status":"running","loop_count":N}`
- Stopped: `{"status":"stopped","reason":"loop_limit|same_error|plan_streak|empty_diff|critical","loop_count":N}`
- Completed: `{"status":"completed","loop_count":N}`

## Production operating modes
- The breaker is a monitor-only safety control. It monitors runaway execution patterns, but it does not replace duplicate suppression, human review, or durable audit logging.
- Use different state strategies for single-instance and multi-instance deployments.

| Operating mode | State/storage guidance | Operator note |
| --- | --- | --- |
| Single-instance | Lightweight local state can be acceptable for simple duplicate suppression. | Use only when concurrency is low and all executions share the same runtime state. |
| Multi-instance / concurrent | Use shared persisted state for duplicate keys before side effects. | Prefer shared storage over workflow-local or per-worker local state. |

## Idempotency and duplicate handling
- Treat duplicate prevention as a separate control from breaker logic.
- If the upstream system provides a stable event ID, use that as the primary duplicate key.
- If no stable event ID exists, use a payload hash as the fallback duplicate key.
- Perform duplicate checks before any external write, send, or approval request.

## Human review timeout policy
- Human review should fail closed.
- If no reviewer decision is received before the timeout, reject or halt the action instead of auto-approving it.
- Document review timeout as an explicit operator policy for any user-facing or externally visible action.

## Audit log storage guidance
- Do not treat `$getWorkflowStaticData` as the primary durable production audit log.
- The breaker state used by this workflow is operational state for breaker evaluation, not a full append-only audit trail.
- Use append-only persisted storage when logs need to survive restarts, support investigation, or be queried by operators.
- Postgres-compatible storage is a good fit when queryable metadata is required.
- Supabase can be used as a stakeholder-visible Postgres-compatible option, but it is not required by this workflow.

## TEST_MODE=1 (no production log overwrite)
Set n8n environment variable `TEST_MODE=1` then provide dummy input files only:

```bash
mkdir -p ~/stillframe/reports/n8n/test
cat > ~/stillframe/reports/n8n/test/dummy_breaker_inputs.json <<'JSON'
{"ts":"2026-02-11T00:00:00Z","done":false,"critical":false,"diff_empty":false,"last_mode":"PLAN","last_status":"ok","last_root_cause":null,"last_message":"plan"}
JSON
```

Optional existing test assets:
- `dummy_run_plan.jsonl`
- `dummy_run_same_error.jsonl`
- `dummy_status_critical.json`

Note: run.jsonl is read-only in this design.
