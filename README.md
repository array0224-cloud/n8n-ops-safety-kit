# n8n-ops-safety-kit

**Stop infinite loops, duplicate sends, and silent failures in production n8n workflows.**

Production n8n is powerful — but once workflows touch real users, real money, or LLM-generated output, missing guardrails become expensive fast. This repo shares three safety patterns I now consider essential in any AI-in-the-loop workflow: loop protection, human review, and audit logging.

---

## What breaks in production

These are the failure modes that don't show up in tutorials:

| Failure | What happens | Cost |
|---|---|---|
| **Infinite loop** | A webhook triggers itself, or an error handler retries forever | Burned API credits, rate-limit bans |
| **Duplicate execution** | Retry logic + no idempotency = same action fires multiple times | Double charges, duplicate notifications |
| **Silent data loss** | A node fails mid-chain, downstream nodes never run, no one gets alerted | Missing records, broken state |
| **Unreviewed AI output** | LLM generates content that goes straight to users without human check | Reputation damage, incorrect information sent |
| **No audit trail** | Something went wrong last Tuesday — no logs, no evidence, no way to reproduce | Hours of guessing, zero accountability |

If you've hit even one of these, these patterns are for you.

---

## How they fit together

![Architecture Overview](images/architecture-overview.svg)

---

## 3 safety patterns

### 1. Circuit Breaker — Kill runaway loops before they kill your budget

Caps execution count per trigger within a time window. If the cap is exceeded, the workflow halts and fires an alert instead of continuing.

**Included:** `circuit-breaker.json` — importable n8n workflow with rate-limited execution and configurable alert fallback. Works standalone — connect your trigger, set the cap, and it runs.

```
Trigger → Count Check → IF under cap → Continue
                       → IF over cap  → Alert + Stop
```

### 2. Human Review Gate — Force a checkpoint before any AI output reaches users

Pauses execution and routes the AI-generated result to a human reviewer (Slack, email, or webhook) before release. Configurable auto-approve for low-risk outputs.

**Included:** `human-review-gate.json` — review checkpoint workflow for AI-generated output. Connects between any LLM node and your delivery step.

```
AI Node → Review Queue → Human Decision → IF approved → Send
                                        → IF rejected → Log + Revise
```

### 3. Audit Logger — Record every run so you can prove what happened

Writes structured logs (trigger, input hash, output summary, status, timestamp) for every execution. Designed for append-only storage so logs can't be silently edited.

**Included:** `audit-logger.json` — structured execution log workflow with append-only design. Attach to any existing workflow as a post-execution hook.

```
Any Workflow → Post-Execution Hook → Append to Log Store
```

---

## Example use case: AI grading pipeline

These patterns were extracted from a production AI system that scores written responses, where mistakes directly reach end users. Here's how the three patterns compose:

```
User submits answer
  → AI scores the response (LLM call)
  → Circuit Breaker prevents retry storms on LLM failures
  → Human Review Gate holds the result for human review
  → Audit Logger records the full processing trace
  → Result released to user
```

Every pattern in this repo was designed under the constraint: **"a wrong output reaches a real person."** That's why they exist — not as best practices, but as scar tissue.

---

## Quick start

### Import a workflow

1. Download any `.json` file from `workflows/`
2. In n8n: **Workflows → Import from File**
3. Update the credential/connection nodes for your environment
4. Test with a safe trigger before enabling in production

### Recommended order

If you're evaluating the patterns for the first time:

1. Start with `circuit-breaker.json` — easiest to test, immediate feedback
2. Add `audit-logger.json` next — low risk, gives you visibility into what's running
3. Add `human-review-gate.json` last — use this wherever output reaches users directly

### Folder structure

```
workflows/
  circuit-breaker.json
  human-review-gate.json
  audit-logger.json
images/
  (architecture diagrams)
README.md
```

---

## Why trust this?

These aren't theoretical templates. They're extracted from **StillFrame**, a solo-operated AI product studio running multiple AI-in-the-loop workflows in production — including an AI-powered scoring system where incorrect output directly impacts real users.

The patterns went through iteration under real failure pressure:
- Circuit breaker thresholds tuned after actual runaway loops
- Review gate flow designed after a near-miss on unreviewed AI output
- Audit logger schema shaped by "what do I actually need when debugging at midnight?"

If you're running n8n workflows that touch real users or real money, these patterns come from someone doing the same thing.

---

## Free vs Full Kit

Everything in this repo is free, importable, and functional on its own. The full kit adds the pieces that save you time when going to production.

| | This Repo (Free) | Full Kit (Gumroad) |
|---|---|---|
| 3 core safety workflows (importable JSON) | ✅ | ✅ |
| Architecture diagrams | ✅ | ✅ |
| Slack + email alert templates (ready to connect) | — | ✅ |
| Composite workflow (all 3 patterns pre-wired) | — | ✅ |
| Per-pattern configuration guide with defaults | — | ✅ |
| Edge-case handling notes (retries, timeouts, partial failures) | — | ✅ |
| Production preflight checklist | — | ✅ |
| Priority support via email | — | ✅ |

**→ [Get the Full Kit on Gumroad](https://arrayonaut.gumroad.com/l/n8n-ops-safety-kit)**

---

## Contributing

Found an edge case? Have a failure story? Open an issue — safety patterns get better with more scar tissue.

---

## License

The workflow files and documentation in this repository are released under the [MIT License](LICENSE).

The Full Kit available on Gumroad is a separate product and is not included in this repository.
