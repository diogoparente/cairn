---
name: cairn-publish
description: "Cairn publish: land an already-verified change."
disable-model-invocation: true
---

# cairn — publish (step 5 only, for an already-verified change)

**When the human says publish / land it / ship it** — a verification agent already verified the change and
the human confirmed the verdict — you are the publisher, not the verifier.

Run **step 5 Land & record only**. Do not re-tick the acceptance criteria. Do not re-run the gates. Do not
run the story review. Verification can be delegated; the land is its own pass. Repeating work the verifier
and the human already accepted is what makes publishing slow.

## Preconditions — check, don't redo

1. **The verified tree is the tree you land.** Compare the commit SHA / working tree you are about to land
   with the one the verdict names (`git rev-parse HEAD`, `git status --porcelain`). If they differ —
   anything uncommitted, rebased or edited since — stop and say so: it needs re-verification, not
   publication.
2. **The verdict exists.** Name its evidence: the acceptance criteria ticked, the gate numbers, the story
   verdict, the human's confirmation. Missing evidence is a question for the human — not a reason to re-run
   everything yourself.

## Land

- Commit only what is still missing, in the shape `principle-story` requires (conventional head, why-first
  body). Never rewrite the verified commits.
- Merge to the default branch and push — or open the PR and merge it where the repo requires a PR.
- Deploy if the repo deploys on push, then **prove the landed artifact with one live check**: the URL or
  command that shows the change is served (status, expected content, version). That proves *publication*
  — the publisher's gate — not the change.
- Record once: the `docs/upgrades.md` row (linking the verification and the live check) and, where the repo
  keeps it, `docs/workflow.json`.

## Rules

- **Never publish a tree that was not verified.** When in doubt, one line to the human beats a green tick.
- Don't restate the verifier's work as your own: the report says who verified it and cites the evidence.
- Say plainly what you did not verify (e.g. no deploy surface; the live check only covers the HTML).

## Done when

- [ ] verified tree == landed tree, SHAs noted
- [ ] landed: the SHA is on the default branch (and the PR link, if any)
- [ ] live artifact proved — or "not verified" said plainly
- [ ] ledger row + workflow state recorded
- [ ] report: what landed, where, who verified it, what was not checked
