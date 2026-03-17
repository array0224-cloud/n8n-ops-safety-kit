# StillFrame Task Templates

---

## SPEC Template

File: `docs/specs/YYYY-MM-DD-<topic>.md`

```markdown
# [Feature Name] Spec

## Goal
[1文: 何を実現するか]

## Background
[なぜ必要か。現状の問題点]

## Requirements
- [ ] [具体的な要件1]
- [ ] [具体的な要件2]
- [ ] [具体的な要件3]

## Approach
[選択したアプローチ。2〜3文]

### Alternatives Considered
- **[案B]:** [却下理由]
- **[案C]:** [却下理由]

## Scope
### In scope
- [含むもの]

### Out of scope
- [含まないもの]

## Files affected
- Create: [paths]
- Modify: [paths]

## Open questions
- [未解決の問題があれば。なければ「None」]
```

---

## PLAN Template

File: `docs/plans/YYYY-MM-DD-<feature>.md`

```markdown
# [Feature Name] Implementation Plan

**Goal:** [1文]
**Architecture:** [2〜3文]
**Tech Stack:** [主要技術]

## File Structure
| File | Responsibility |
|---|---|
| `path/to/file.ts` | [1行で責務] |
| `tests/path/test.ts` | [テスト対象] |

---

### Task 1: [Component Name]
**Type:** feature | bugfix | refactor | ui | ops | config
**Risk:** high | low
**Files:**
- Create: `exact/path`
- Modify: `exact/path`
- Test: `tests/exact/path`

- [ ] Step 1: Write failing test
- [ ] Step 2: Run test, confirm failure
- [ ] Step 3: Write minimal implementation
- [ ] Step 4: Run test, confirm pass
- [ ] Step 5: Commit

### Task 2: ...
```

---

## REVIEW Templates

### Spec Review Output

```markdown
## Spec Review: Task [N]

**Status:** ✅ Spec compliant | ❌ Issues found

**Issues (if any):**
- `file:line` — [what is missing/extra/misunderstood]

**Notes:**
- [optional observations]
```

### Safety Review Output

```markdown
## Safety Review: Task [N]

**Status:** ✅ Safe | ❌ Safety issues found

**Checks:**
- [ ] No changes outside allowed_files
- [ ] No existing test breakage
- [ ] No destructive operations (DELETE/DROP/rm -rf)
- [ ] No auth/permission changes
- [ ] No secret/env exposure

**Issues (if any):**
- `file:line` — [description]
```

### Quality Review Output

```markdown
## Quality Review: Task [N]

**Status:** ✅ Approved | ⚠️ Approved with notes | ❌ Issues found

**Strengths:**
- [what was done well]

**Issues:**

#### Critical (must fix)
- `file:line` — [description] — [why it matters]

#### Important (should fix)
- `file:line` — [description]

#### Minor (nice to have)
- `file:line` — [description]

**Assessment:** Ready to merge | Needs fixes
```

---

## TASK RESULT Template

```json
{
  "task_id": "task-NN",
  "status": "success | partial | done_with_concerns | blocked | needs_context",
  "files_changed": [],
  "commits": [],
  "verification": {
    "command": "",
    "exit_code": 0,
    "timestamp": "",
    "summary": ""
  },
  "review_results": {
    "spec": { "status": "pass | fail", "issues": [] },
    "safety": { "status": "pass | fail", "issues": [] },
    "quality": { "status": "pass | pass_with_notes | fail", "issues": [] }
  },
  "concerns": "",
  "failure_count": 0
}
```

### Status Guide

| Status | When to use | Next task? |
|---|---|---|
| `success` | All acceptance criteria met, all verification passed | Yes |
| `partial` | Some work done, cannot complete | No |
| `done_with_concerns` | Complete but non-fatal concerns exist | Conditional |
| `blocked` | Cannot proceed. State what you tried and what stopped you | No |
| `needs_context` | Missing information. State exactly what is needed | No |
