---
name: recursive-upgrade
description: "Use to run one recursive upgrade cycle on an app repo."
version: 1.0.0
author: Diogo Parente
license: MIT
metadata:
  hermes:
    tags: [harness, loop, upgrade, saas, product]
    related_skills: [diogo-harness, improve-app, grow-app, improve-code-quality, conversion-optimization]
---

# Recursive Upgrade

The loop that makes an app improve itself: one verified change per cycle, recorded so the next cycle starts
from evidence instead of memory. Run it on a repo when asked ("run a cycle", "what's next for <app>") or on a
schedule — daily for code health, weekly for product/growth.

## When to Use

- the user says "run a cycle", "what's next for <app>", "make it improve itself";
- a scheduled run (daily code health, weekly product/growth);
- after a deploy, once the metric window named in the last PRD closed.

## The cycle

| # | Phase | You produce | How |
|---|---|---|---|
| 0 | Ledger | what is already done | read `docs/upgrades.md` (last 10 rows); never repeat a row; a failed row needs a new reason |
| 1 | Observe | facts, not opinions | `scripts/observe.sh <repo>` · gates · `npx @wondelai/harness-audit --format json` · `docs/readiness.json` · analytics (PostHog) · error log · deferred ledger items |
| 2 | Rank | ONE gap | score = (users × frequency × severity) ÷ effort. Write the top 3 in one line each, pick the first |
| 3 | Spec | `docs/prd/<slug>.md` | problem · evidence · scope · out of scope · acceptance criteria · metric · rollback (`templates/docs/prd.md`) |
| 4 | Build | branch + commit | `feat/<slug>`; delegate to `omp` with the PRD and the gates; it must not touch the gates |
| 5 | Verify | independent proof | re-read the diff; run typecheck/lint/test/build yourself; check every acceptance criterion; responsive `scrollWidth === clientWidth` at 375/768/1440 |
| 6 | Measure | before → after | wait the window named in the PRD (≥24 h for UX, 7 days for conversion); compare with the baseline |
| 7 | Record | ledger row | append to `docs/upgrades.md`: date, slug, gap, change, metric, outcome |
| 8 | Repeat | the next cycle | start at 1; see stop conditions |

## Evidence order in Observe

Cheapest and most objective first — stop at the first thing that is clearly broken:

1. **Gates failing or missing** — run them before anything else.
2. **Harness audit** — `npx @wondelai/harness-audit --format json` (instructions, permissions, hooks, test oracles).
3. **Readiness** — `docs/readiness.json` when the repo keeps one (`done` / `pending` per area).
4. **The funnel** — where users stop: landing → signup → first value → paid. Take the biggest drop-off.
5. **Runtime errors** — the most frequent error in the logs.
6. **Ledger** — a gap a previous cycle deferred for lack of evidence.

A gap with no number attached is an opinion, not a candidate.

## Rules

- **One change per cycle.** Nothing else rides along.
- **Never weaken a gate.** If a test must change, say why in the PRD and add a new test for the behaviour.
- **No new dependency** unless it pays for itself in the cycle's metric.
- **Human review** for anything touching auth, payments, schema migrations or secrets: prepare the PR,
  describe the risk, stop there.
- **A failed cycle is a valid cycle:** record it, do not retry the same approach blindly.
- **The ledger is append-only.** Never edit past rows.
- No `docs/upgrades.md` → create it from `templates/docs/upgrades.md`. No `AGENTS.md` → create it from
  `templates/AGENTS.md` (≤150 lines).

## Stop / continue

- **Continue** while the top-3 gap scores above the bar and the last cycle didn't regress anything.
- **Stop** when the top 3 gaps are below the bar, two cycles in a row failed, or a human says stop.

## After the cycle

Report in one message: the gap (with evidence) · what changed (branch, files) · gate numbers · metric
before → after · the ledger row · the next candidate.
