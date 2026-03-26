# n8n Community Feedback Synthesis

## Executive summary

- The strongest signal from the thread is that production safety should bias toward persisted state, early duplicate rejection, and fail-closed review behavior.
- The current monitor-only breaker direction still holds, but the surrounding operational story is incomplete in the docs: dedupe persistence, single-instance vs multi-instance tradeoffs, and review timeout policy are not spelled out.
- The highest-leverage product changes are not more breaker rules. They are explicit idempotency storage guidance, append-only audit logging guidance, and a documented auto-reject review policy.

## Documentation impact

- The production-operator README at `reports/n8n/README.md` should carry the final operator guidance for monitor-only breaker scope, duplicate prevention, review timeout policy, and audit log storage expectations.

## What we learned

- Loops should be minimized in production where simpler flow control can achieve the same result.
- Duplicate protection should happen before work starts, using a provider event ID when available or a payload hash when it is not.
- Persistent audit state should live outside `$getWorkflowStaticData` for production use.
- Single-instance and multi-instance deployments need different guidance for dedupe state.
- Human review timeout should fail closed. The thread consistently supported auto-reject over auto-approve.
- Stakeholder-visible logs matter. Supabase was suggested as a practical append-only store for teams that want browser-readable logs without direct database tooling.

## What changes product direction

- Dedupe needs to be treated as a first-class control, not an implied pattern.
  - Current docs explain breaker evaluation but do not define where idempotency state should live.
- Audit logging guidance needs to move from local workflow state toward persisted append-only storage.
  - The replies consistently push away from `$getWorkflowStaticData` for production durability.
- Human approval policy needs an explicit timeout default.
  - The replies align on auto-reject, which is a concrete operational decision, not just a documentation note.

## What confirms current direction

- The existing monitor-only breaker architecture remains consistent with the feedback.
  - Keeping execution control outside n8n and limiting n8n to evaluation reduces operational blast radius.
- The project's emphasis on visible guardrails is reinforced.
  - Loop protection, human review, and auditability all came back as worthwhile controls.
- Lightweight local state can still be acceptable for smaller deployments.
  - ASSUMPTION: This applies only to single-instance setups with low concurrency and no cross-worker contention.

## Open design questions

- Which storage target should be the documented default for production dedupe state: Postgres, Supabase Postgres, or Redis-backed cache plus durable log?
- What is the minimum dedupe contract the kit should expose?
  - Candidate fields grounded in the feedback: provider event ID, payload hash, first-seen timestamp, duplicate decision.
- Should the docs explicitly separate:
  - single-instance local state for simple installs
  - multi-instance persisted/shared state for anything concurrent
- What timeout window should the review gate recommend by default?
  - ASSUMPTION: The thread supports auto-reject as policy, but does not provide a recommended timeout duration.
- How much operator-facing log visibility should be built into the base kit versus left as an integration example?

## Recommended next moves

1. Document a fail-closed review policy: if reviewer timeout is reached, reject or halt; never auto-approve.
2. Add a dedicated idempotency section that distinguishes provider event ID from payload-hash fallback.
3. Add architecture guidance for single-instance versus multi-instance dedupe storage.
4. Add production audit logging guidance that explicitly warns against relying on `$getWorkflowStaticData` for durable logs.
5. Add one concrete example path for stakeholder-visible logs, with Supabase called out as an option rather than a required dependency.

## Prioritized TODO

### Must implement

- Define and document a production idempotency contract.
  - At minimum: provider event ID when available, otherwise payload hash, checked before side effects.
- Define and document a fail-closed human review timeout policy.
  - Default behavior should be auto-reject or halt, not auto-approve.
- Add a production storage recommendation for audit logs.
  - Append-only persisted storage is the consistent signal from the thread.
- Split architecture guidance into single-instance and multi-instance operating modes.
  - The dedupe storage story is materially different across those modes.

### Nice to implement

- Add a Redis-backed multi-instance dedupe option to the docs as a recommended shared-state pattern.
- Add a Supabase example for append-only audit logs aimed at stakeholder-readable operations.
- Add a short operator checklist for workflows that still use loops.
  - Minimize loop breadth, document exit conditions, and verify duplicate handling up front.

### Documentation only

- Add an explicit warning that `$getWorkflowStaticData` is not the recommended production audit log backend.
- Clarify that breaker logic and dedupe logic solve different failure modes.
  - Breaker stops runaway behavior; dedupe stops repeated processing of the same input.
- Add a short decision table for storage choices.
  - Local state for simple single-instance operation.
  - Shared persistent state for concurrent or multi-instance operation.

## README and docs changes

### Weak or vague today

ASSUMPTION: `reports/n8n/README.md` is the primary operator-facing README for this kit.

- It explains breaker import and webhook behavior, but not idempotency strategy.
- It does not distinguish single-instance and multi-instance deployment constraints.
- It does not explain how human review should behave on timeout.
- It does not say what kind of state is safe to keep in workflow-local storage versus external storage.
- It does not explain that audit logging needs different durability than breaker evaluation state.

### Sections to add

Add these sections after `Webhook response schema` in `reports/n8n/README.md`:

1. `## Production operating modes`
2. `## Idempotency and duplicate handling`
3. `## Human review timeout policy`
4. `## Audit log storage guidance`

### Exact sentences to add

Suggested text for `## Production operating modes`:

> Use different state strategies for single-instance and multi-instance deployments.  
> Single-instance setups can tolerate lightweight local state for simple duplicate suppression.  
> Multi-instance or concurrent setups should use shared persisted state for duplicate checks before side effects.

Suggested text for `## Idempotency and duplicate handling`:

> Treat duplicate prevention as a separate control from breaker logic.  
> If the upstream system provides a stable event ID, store that first and exit early on repeat delivery.  
> If no event ID exists, compute a payload hash and use that as the duplicate key.  
> Perform the duplicate check before any external write, send, or approval request.

Suggested text for `## Human review timeout policy`:

> Human review should fail closed.  
> If no reviewer decision is received before the timeout, the workflow should reject or halt the action instead of auto-approving it.  
> ASSUMPTION: The default timeout duration should be documented separately once operational testing defines a safe baseline.

Suggested text for `## Audit log storage guidance`:

> Do not treat `$getWorkflowStaticData` as the durable production audit log.  
> Use append-only persisted storage when the log needs to survive restarts, support investigation, or be queried by operators.  
> Postgres-compatible storage is a good fit when you need queryable metadata.  
> Supabase is a reasonable option when non-database operators need browser-visible access to the log.

### How to clarify single-instance vs multi-instance architecture

- Add a two-column decision table:
  - `Single-instance`
  - `Multi-instance / concurrent`
- For `Single-instance`, say:
  - local state may be acceptable for lightweight duplicate suppression
  - only if workflow concurrency is low and all executions share the same runtime state
- For `Multi-instance / concurrent`, say:
  - use shared state for duplicate keys before side effects
  - Redis or Postgres-backed state is safer than per-node local memory or workflow-local state
- Keep this at the docs level unless the project actually ships those backends.

### How to clarify dedupe storage options

- Add a short decision list in the idempotency section:
  - `Provider event ID`: preferred when available
  - `Payload hash`: fallback when event ID is unavailable
  - `Local state`: acceptable only for single-instance, low-concurrency operation
  - `Shared persisted state`: required for multi-instance or high-concurrency operation
- Avoid promising a specific shipped backend unless the repo already includes it.

### How to clarify auto-reject policy

- State the policy in one sentence near any human-review docs:
  - `Timeouts must fail closed: no decision means reject or halt.`
- Add one operator note:
  - `Auto-approve on timeout is not recommended for user-facing or externally visible actions.`
- If the docs include examples later, show timeout as a policy input, not as silent behavior.

## Reply drafts

### Benjamin

Thanks, this is useful. I’m leaning toward making idempotency a first-class part of the kit rather than leaving it implicit. In your setup, what fields are you indexing for the early duplicate check, and how are you handling retention on the append-only log table?

### Philippe

The auto-reject point makes sense. For the hash-based dedupe path, how long are you keeping hashes around in practice, and what pushed you toward Supabase over a plain Postgres table for audit visibility?

### Anshul

The point about minimizing loops is helpful. When you replace loops with simpler flow control in production, what failure pattern were you actually seeing most often: duplicate processing, long waits, or retry amplification?
