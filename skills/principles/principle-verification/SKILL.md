---
name: principle-verification
description: "Apply before claiming done: prove it, don't claim it."
disable-model-invocation: true
---

# Verification — prove it, don't claim it

The verification principle of cairn. It applies to any codebase, any language, any runtime.

## The principles behind it

- **Prove it works** — verify the real artifact: run it, read the actual value, inspect the diff.
  Proxies (mtimes, self-reports, cached output, "it compiles") don't count. Run the final check bare and
  last and cite its own exit code.
- **Test behaviour, not implementation** — a test is a claim about what callers can observe: break
  the behaviour and it must fail; change the internals and it must still pass.
- **Verifiable units** — order work as small units that each end in a checkable green
  state; don't advance until it is green.
- **Encode lessons in structure** — a correction that repeats becomes a check (a test, a lint
  rule, an invariant), not another reminder.
- **Fix root causes** — reproduce first, then fix the first state that was wrong.
- **Explain the number** — a number carries its run count, spread and limiter.

## The gate

- Whatever gates the repo declares — typecheck, lint, test, build — run them **bare**, one at a time, and
  report the real numbers (N pass / N fail), never "all green".
- **Never weaken a gate to pass:** no skipped tests, no `--no-verify`, no new exclude or ignore entry, no
  disabled rule, no `@ts-ignore` / `type: ignore` sprawl. Fix the cause or say plainly why not.
- **Re-run the gates yourself.** Another agent's report is a claim, not proof — *unless* the human puts you
  in the publisher role: a verification agent verified, the human accepted the evidence and said *publish*.
  Then you check the verified tree is the tree you land and prove the publication (`cairn-publish`); you do
  not re-run the gates.
- **A piped gate has no exit status.** `cmd | tail` returns `tail`'s status; use pipefail or read the first
  command's status.
- **A gate that went green by excluding files is not green.** Read lint/typecheck config diffs as
  carefully as the code.

## Tests assert behaviour

- One behaviour per test; the name says what a user of the code can observe, not the function name.
- No tautologies, no mock echoes, no `.only`.
- **Red before green.** A guard you have not seen fail is not a guard: break the predicate, watch the test
  fail, restore, watch it pass.
- Pin the result, not the path: return values, status, errors, row state — not internal call order.

## Protect the oracle

- `CODEOWNERS` (or the repo's equivalent) on the tests, CI config and the rule files, with required review.
  An agent optimising for "exit code 0" will eventually weaken the test, not the code.
- A delegated agent must never edit its own grading rubric. If a fix changes a rule, read the diff of every
  test it touched — the new assertion must fail on the old code.
- CI on every pull request runs the whole loop.

## Evidence

- Commands run, their exit codes, and the numbers they printed.
- Acceptance criteria ticked one by one (in the running app when the surface is a UI).
- **Say what was not verified** — plainly. The weakest part named beats a green checklist.
- A number that matters gets explained: where it was measured and its limits.

## Done when

- [ ] every gate run by me, bare, with its numbers reported
- [ ] new behaviour has a test that fails without the fix
- [ ] no gate weakened (config diff clean, no exclusions added)
- [ ] criteria ticked one by one; UI checked in the app
- [ ] evidence recorded; gaps named
