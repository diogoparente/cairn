---
name: principle-story
description: "Apply when committing: the commit series tells the story of the change."
disable-model-invocation: true
---

# Story — the commits tell the story

The story principle of cairn. It applies to any codebase, any language, any runtime — whenever you commit.

The test is the one `cairn-story` runs: a reader with no context reads the commit series and rebuilds the
goal of the change. If the series cannot carry it, the reader fails.

## The principles behind it

- **One concern per commit** — a commit is one sentence of the story; a mixed commit ("feat + refactor +
  test") cannot be told.
- **Each commit green** — order the work so every step ends in a checkable state; a broken middle commit
  cannot be read.
- **Order is argument** — evidence first (the failing test), then the change, then the wiring, then the
  record. Subtraction before addition.
- **Say why, not just what** — the diff says what changed; the message says why this step exists and
  what it proves.

## The rules

1. **Conventional head:** `type(scope): imperative summary` — `feat`, `fix`, `refactor`, `perf`, `test`,
   `docs`, `chore`, `build`, `ci`.
2. **Why-first body.** The body says what problem this step solves in the story. When a PRD exists, end
   with `Refs: docs/prd/<slug>.md`.
3. **One behaviour per commit.** Never mix a refactor with a behaviour change: two commits.
4. **Every commit stands on its own** — the repo's gates are green on that commit (it would pass CI on
   its own).
5. **The order tells the story:** failing test → minimal change → wiring → record (`docs/upgrades.md`,
   `docs/workflow.json`).
6. **No `wip`, `fixup`, `misc`, `more changes`.** A message that could describe any change fails the
   story: squash or drop it before review.
7. **Never write a message to impress a reader** — it must describe what the diff actually does. A claim
   the diff cannot back up is a lie the story gate will catch.

## Done when

- [ ] `git log --reverse --oneline base..HEAD` reads as the story of the goal
- [ ] every commit: one concern, conventional head, why in the body
- [ ] every commit would pass the gates on its own
- [ ] no `wip` / `fixup` / `misc` left in the series
