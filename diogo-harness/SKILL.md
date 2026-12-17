---
name: diogo-harness
description: "Use when picking the right journey or framework skill."
version: 1.0.0
author: Diogo Parente
license: MIT
metadata:
  hermes:
    tags: [harness, routing, product, saas, code]
    related_skills: [recursive-upgrade, improve-app, grow-app, improve-code-quality, conversion-optimization]
---

# Diogo harness

The router for a solo founder who is also a senior engineer. Diogo builds a portfolio of small SaaS products
(ourday.io, Slottie, gbr, Lusit) in TypeScript — Next.js 16 App Router, Postgres + Drizzle, better-auth, bun —
delegates code to the `omp` CLI, and wants a PRD before implementation and honest gates after.

Load this skill first when a task is non-trivial: it picks the journey or framework and states the rules that
apply to whatever you pick.

## When to Use

- a non-trivial task in Diogo's repos (code, product, growth) and you need to pick the right framework;
- before loading a journey — this routes you to the right one;
- unsure which rule applies: PRD, gates, verify, record — they are below.

## The house rules

1. **PRD first.** Anything beyond a one-liner gets `docs/prd/<slug>.md`: problem · evidence · scope ·
   out-of-scope · acceptance criteria · metric · rollback. No PRD yet → write it before touching code.
2. **Gates are sacred.** typecheck · lint · test · build. Never weaken a gate to pass (no skipped tests, no
   disabled rules, no `--no-verify`). Report the real numbers.
3. **Verify independently.** A green gate is not proof: re-read the diff, run the gates yourself, check the
   acceptance criteria on the running app (responsive: `scrollWidth === clientWidth` at 375/768/1440).
4. **One change per cycle.** If you found three problems, fix the smallest one that unblocks the metric.
5. **Record it.** Every upgrade cycle ends with a row in `docs/upgrades.md`; the next cycle starts from it.
6. **No secrets in output.** Never print, log or commit a credential or token.

## Route the task

| The task | Load |
|---|---|
| "make this app better", feels rough, UX friction | `improve-app` (journey) |
| "grow this app": activation, retention, referrals | `grow-app` (journey) |
| code smells, weak tests, refactor, "clean this up" | `improve-code-quality` (journey) |
| landing/funnel leaks, traffic but no signups | `conversion-optimization` (journey) |
| a new product or app from scratch | `create-app` (journey) |
| "do this repeatedly, without being asked" | `recursive-upgrade` (loop) |
| positioning, what are we really selling | `obviously-awesome` |
| talk to customers before building | `mom-test` |
| pricing, willingness to pay | `monetizing-innovation`, `hundred-million-offers` |
| homepage copy that converts | `storybrand-messaging`, `one-page-marketing`, `made-to-stick` |
| interface audit with severity 0–4 | `ux-heuristics` |
| layout, spacing, visual hierarchy | `refactoring-ui` |
| "is this insanely great?" | `steve-jobs-design-review` |
| habit loops, retention mechanics | `hooked-ux`, `improve-retention` |
| which metric matters, analytics | `lean-analytics` |
| experiments, MVPs, discovery interviews | `lean-startup`, `design-sprint`, `continuous-discovery`, `inspired-product`, `lean-ux` |
| architecture, boundaries, data model | `clean-architecture`, `system-design`, `ddia-systems`, `domain-driven-design` |
| legacy code with no tests | `working-with-legacy-code` |
| clean code habits, refactor patterns | `clean-code`, `refactoring-patterns`, `software-design-philosophy`, `pragmatic-programmer` |
| ship / release checklist | `release-it` |
| agent harness, AGENTS.md, CI as an oracle | `harness-audit` |
| perceived performance | `high-perf-browser` |
| a tiny, opinionated product | `37signals-way` |
| motivation design (autonomy, mastery, purpose) | `drive-motivation` |
| iOS screen conventions | `ios-hig-design` |
| persuasion, honest influence | `influence-psychology` |
| the small details that feel alive | `microinteractions` |
| what the interface teaches users | `design-everyday-things` |
| any coding task — smallest change that fully solves it | `ponytail` (lite · full · ultra) |
| a behaviour change, test first | `test-driven-development` |
| a bug you don't understand yet | `systematic-debugging` |
| before commit / merge | `requesting-code-review`, then `simplify-code` |
| a cheap proof of an idea | `spike` |
| codebase size / LOC | `codebase-inspection` |
| is it ready for real users? | `production-readiness-audit` |
| did the change land in production? | `production-deploy-verification` |
| codebase grown slow and tangled | `architecture-optimization` (journey) |
| architecture before building | `design-code-architecture` (journey) |
| debt paid down in place | `remove-technical-debt` (journey) |
| docs a reader can follow | `technical-documentation` |
| security review before merge | `security-practices` |
| exploratory QA of the running web app | `dogfood` |
| Node debugging with breakpoints | `node-inspect-debugger` |
| multi-tenant subdomains + RLS | `multi-tenant-subdomain-saas` |
| prototype → real DB/API layer | `mvp-fullstack` |
| typography / type system for the web | `web-typography` |
| award-level landing page | `top-design` |
| quiz / scorecard lead funnel | `scorecard-marketing` |
| website journey: create · improve · grow | `create-website`, `improve-website`, `grow-website` |

Journeys ask one decision question per phase and keep state in `docs/` (`CUSTOMER.md`, `DESIGN.md`,
`POSITIONING.md`, `IMPROVE-APP-PLAN.md` …). When you load one, run it **phase by phase** and resume from those
files — do not improvise around it.

## The loop in one line

`recursive-upgrade` = observe → rank → PRD → build → verify → measure → record → repeat, one verified change
per pass, ledger in `docs/upgrades.md`.

## What a good hand-off looks like

- the PRD (or ledger row) names the evidence and the metric;
- gates: exact numbers (typecheck 0 · lint 0 · tests N pass / N fail · build 0);
- the user-visible change described in one sentence and checked in the browser;
- anything not verified says so plainly.
