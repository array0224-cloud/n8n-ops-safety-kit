# StillFrame Operating Rules

## Iron Laws (always in effect)

- Human handles judgment and aesthetic audit only. All implementation, verification, review, and reporting is agent's responsibility
- Git is SSOT
- No completion claim without fresh verification evidence. Run the command, read the output, THEN claim
- No production code without a failing test first (domain logic, bugfix, API layer)
- No fix attempt without root cause investigation first. Measure before guessing
- Structural or behavior changes require SPEC-GATE: spec must be approved before any code change
- FORBIDDEN: direct push to main, changes outside allowed_files, completion claims without evidence

## When starting a task

Before implementation, read and follow `docs/agent/stillframe-dev-protocol.md`.
Use output templates from `docs/agent/task-templates.md`.

## Task routing

- Structural change -> SPEC-GATE -> PLAN-WRITER -> TASK EXECUTION -> REVIEW -> BRANCH-FINISH
- Bug fix -> SYSTEMATIC-DEBUGGING -> reproduction test -> fix -> VERIFICATION
- Minor change -> direct implementation -> EVIDENCE-FIRST-TESTING -> VERIFICATION

## Runner.js controls

You operate under runner.js supervision. It tracks failure count, enforces stop policy, and verifies evidence. If you are stopped, comply. If blocked, report clearly - there is no penalty for BLOCKED status.
