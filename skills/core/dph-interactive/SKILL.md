---
name: dph-interactive
description: "Use for dph --interactive: the dph loop steered by a grilling round."
disable-model-invocation: true
mode: true
icon: message-circle
color: violet
reminder: The user said "dph --interactive" or "use dph in interactive mode"? Run dph-interactive — grill first, then the normal dph loop.
---

# dph — interactive mode

`dph --interactive` — say **"use dph in interactive mode"** — is the normal dph loop with the human steering
it: the agent asks instead of assuming, before the spec is written and at every fork after that.

Use it when the request is loose, when there is a real fork left open (scope, acceptance criteria, a
trade-off), or when the user asked to be grilled. Autonomous runs (cron, background agents) never use it.

Everything in `dph-mode` still holds — PRD before code · gates sacred · verify independently · one change
per cycle · record in `docs/upgrades.md` · no secrets · say what was not verified.

## The grilling round

Map the work as a **decision tree**: every decision branches into the decisions that hang off it.

1. **The frontier.** List the decisions whose prerequisites are already settled — the ones you can ask
   now without guessing at an answer you have not heard. Anything that depends on an open question waits
   for a later round.
2. **One round at a time.** Ask the whole frontier in one message. Number the questions and give each
   **your recommended answer**; word the question so "yes" accepts the recommendation:

   ```
   ❓ **Q1 — <title>**: <question, options, consequences>

   ➡️ <your recommended answer>
   ```
3. **Wait.** Do not code, do not write the PRD, do not run anything that commits to an answer until the
   answers arrive.
4. **Facts are yours; decisions are the human's.** Look up everything you can from the repo, the docs,
   the tools or the web yourself — never ask what you can find.
5. **Next round.** The answers reshape the tree: recompute the frontier and ask again. Done when the
   frontier is empty and the user confirms.
6. **Write it down.** Put the settled answers in `docs/prd/<slug>.md` under `## Decisions`
   (question → answer), then continue the ordinary loop: Spec → Build → Verify → Land & record.

## Steering the rest of the flow

The same move applies after the PRD: a decision that surfaces during Build or Verify goes to the user as
a numbered question with a recommended answer, and the answer is appended to `## Decisions` — the PRD
stays the record of what was decided and why.

## Done when

- [ ] the frontier is empty; every answer recorded
- [ ] `docs/prd/<slug>.md` carries `## Decisions`
- [ ] the loop continues from the step the question interrupted
