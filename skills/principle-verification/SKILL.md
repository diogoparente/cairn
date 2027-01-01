---
name: principle-verification
description: "Apply before claiming done: prove it, don't claim it."
disable-model-invocation: true
version: 1.1.0
author: Diogo Parente
license: MIT
metadata:
  hermes:
    tags: [dph, verification, testing, gates, evidence, code-review]
    related_skills: [dph-mode, principle-security, test-driven-development, requesting-code-review]
---

# Verification — prove it, don't claim it

A dph principle. Apply it before claiming anything is done, and whenever a run is delegated to another agent.

## The gate

- One command per gate, **run bare**: `typecheck` · `lint` · `test` · `build`. Report the real numbers
  (N pass / N fail), not "all green".
- **Never weaken a gate to pass:** no skipped tests, no `--no-verify`, no new exclude in the linter or
  tsconfig, no disabled rule, no `@ts-ignore` sprawl. Fix the cause or say plainly why it cannot be fixed now.
- **Re-run the gate yourself.** Another agent's report is a claim, not proof.
- **A piped gate has no exit status.** `bun run lint | tail -2` returns the `tail` status; use
  `set -o pipefail` or read `${PIPESTATUS[0]}`.
- **A gate that went green by excluding files is not green.** A new ignore entry (`!**/*.md`, `.eslintignore`,
  a `tsconfig` exclude) is a weakened gate. Read the diff of linter/typecheck config as carefully as the code.

## Tests assert behaviour

- One behaviour per test; the test name says the behaviour the user observes, not the function name.
- No tautologies (`expect(true).toBe(true)`), no mock echoes, no `.only()`.
- **Red before green.** A guard you have not seen fail is not a guard: break the predicate, watch the test
  fail, restore, watch it pass. A test written to pass and never observed failing proves only that it runs.
- **Pin the result, not the path:** observable output, status, row state — not internal call order.

## Protect the oracle

- `CODEOWNERS` on `tests/`, `.github/`, `AGENTS.md`, the lint/type configs — with required review.
  An agent optimising for "exit code 0" will eventually weaken the test, not the code.
- The delegated agent must never edit its own grading rubric; if a fix changes a rule, read the diff of every
  test it touched — the new assertion must fail on the old code.
- CI on every pull request runs the whole loop: typecheck **and** lint **and** tests.

## Evidence

- Commands run + exit codes + the numbers they printed.
- Acceptance criteria checked one by one (in the running app when the surface is UI).
- **Say what was not verified** — plainly. The weakest part named is worth more than a green checklist.
- A number that matters (latency, count, memory) gets explained: where it was measured and its limits.

## Checklist

- [ ] typecheck · lint · test · build run by me, numbers reported
- [ ] new behaviour has a test that fails without the fix
- [ ] no gate weakened (config diff clean, no exclusions added)
- [ ] acceptance criteria ticked one by one; UI checked in the app
- [ ] evidence in the PR; gaps named
