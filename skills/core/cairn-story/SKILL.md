---
name: cairn-story
description: "Use for cairn --story: a fresh reader rebuilds the goal from the commits; discrepancies loop back."
disable-model-invocation: true
mode: true
icon: book-open
color: green
reminder: The user said "cairn --story", "story review" or "factory mode"? Run cairn-story — a fresh reader reconstructs the goal from the commit series, and discrepancies loop back to an implementer.
---

# cairn — story review (the reconstruction gate)

`cairn --story` — say **"use cairn in story mode"** — is the gate that certifies the change can be read.
A reader with no context rebuilds the goal of the change from its **commit series** alone; a judge
compares that reconstruction to the PRD; discrepancies go back to an implementer; repeat until they match.

It runs **after step 4 Verify** (gates green, criteria ticked) and **before step 5 Land & record**. It
certifies legibility — it never replaces the gates or the principles.

## Preconditions

- `docs/prd/<slug>.md` exists — the answer key (problem, scope, non-goals, acceptance criteria, metric,
  principles touched).
- The branch carries a commit series in `principle-story` shape.
- The repo's gates are green.

## Three contexts, never shared

1. **Implementer** — wrote the change and knows the goal. Never its own reviewer.
2. **Reader** — a fresh context (new session / subagent) that gets **only the commit series**:
   `git log --reverse -p <base>..HEAD`. It is never given the PRD, the task prompt, the branch name, the
   PR text, or the ledger. Answer-key files are stripped from its view: a commit that only adds or edits
   `docs/prd/` or the `docs/upgrades.md` row is not shown.
3. **Judge** — gets the original PRD and the reader's reconstruction; returns `MATCH` or a numbered
   discrepancy list.

## What the reader writes — `docs/prd/<slug>.reconstruction.md`

Derived from the commits only:

- **Problem** — what was wrong, in one paragraph.
- **Outcome** — what is now true that was not (observable).
- **Scope** — what was changed.
- **Out of scope** — what was visibly not touched.
- **Acceptance** — how you would check it, from the tests and the diffs; name the test file per claim.
- **Principles touched** — which of scalability, UX, security, verification, story the diff invokes.

Rules for the reader: every claim cites its evidence (a path, a test name). A claim you cannot point at
in the diff is invented — drop it. Where the diff does not say, write *not inferable*; do not guess.

## The rubric (judge)

Compare the reconstruction to the PRD on six lines: **Problem · Outcome · Scope · Non-goals ·
Acceptance criteria · Principles touched**.

- A discrepancy is: a PRD item missing from the reconstruction, a PRD item contradicted by it, or a
  reconstruction claim the diff cannot support.
- Verdict `MATCH` only with **zero** discrepancies.
- Otherwise `DISCREPANCIES`, numbered; each names the PRD line it fails and the evidence gap.
- Do not grade the prose.

## The loop

1. Implementer finishes, gates green → **reader** runs → **judge** runs.
2. `MATCH` → step 5 Land & record.
3. `DISCREPANCIES` → back to an **implementer** with the numbered list. It fixes the *commit series*
   (split, reorder, reword where true; add the missing test, evidence or code), then the reader and judge
   run again.
4. **Cap: 3 rounds.** On the third failure, stop and hand the discrepancy list to the human.
5. Record the verdict: `docs/prd/<slug>.reconstruction.md` holds the reader output and the judge verdict;
   the ledger row ends with `story: MATCH` (or `story: 3 rounds — see <slug>.reconstruction.md`).

## Rules

- A reconstruction is a measurement of the commit series, not a verdict on the implementer.
- **Never edit the PRD to make the comparison pass** — that is moving the answer key. If the goal really
  changed, that is a decision: record it in `## Decisions` (interactive mode) and re-spec.
- No fresh context, no story gate: say so plainly rather than letting the implementer review itself.
- Bounded: after 3 rounds a human decides.

## Done when

- [ ] judge verdict `MATCH`, or 3 rounds and the human holds the list
- [ ] `docs/prd/<slug>.reconstruction.md` holds reader + verdict
- [ ] the ledger row records the story verdict
