# harness

Diogo's agent harness: a curated slice of [wondelai/skills](https://github.com/wondelai/skills) plus an
engineering practice pack, re-cut around one loop that keeps making the SaaS portfolio better, one verified
change at a time.

**Who it is for.** A senior engineer who is also a solo founder: TypeScript, Next.js 16, Postgres + Drizzle,
better-auth, bun; products ourday.io, Slottie, gbr, Lusit; coding delegated to the `omp` CLI; PRD first,
gates that are never weakened, evidence after every change.

## What is in the box

| | Skills |
|---|---|
| **Router** (custom) | `diogo-harness` — the map: which journey or framework to load for a task, and the house rules |
| **Loop** (custom) | `recursive-upgrade` — the cycle: observe → rank → PRD → build → verify → measure → record → repeat |
| **Journeys** (wondelai) | `create-app`, `improve-app`, `grow-app`, `improve-code-quality`, `conversion-optimization`, `architecture-optimization`, `design-code-architecture`, `remove-technical-debt`, `create-website`, `improve-website`, `grow-website` |
| **Frameworks** (wondelai) | the 34 skills those journeys orchestrate (jobs-to-be-done, ux-heuristics, clean-code, clean-architecture, refactoring-patterns, refactoring-ui, cro-methodology, ddia-systems, system-design, …) |
| **Judgment** (wondelai) | `obviously-awesome`, `mom-test`, `monetizing-innovation`, `one-page-marketing`, `harness-audit`, `web-typography`, `top-design`, `scorecard-marketing` |
| **Engineering practice** (Hermes library) | `ponytail` (smallest complete change), `test-driven-development`, `systematic-debugging`, `node-inspect-debugger`, `requesting-code-review`, `simplify-code`, `spike`, `codebase-inspection`, `dogfood` (exploratory QA), `production-readiness-audit`, `production-deploy-verification`, `multi-tenant-subdomain-saas`, `mvp-fullstack` |
| **Security** (custom) | `security-practices` — the 12-check SaaS security review (authz, secrets, XSS, payments, RLS, …) |
| **Templates** | `templates/repo-brief.md` (copy to `<repo>/AGENTS.md`), `templates/docs/prd.md`, `templates/docs/upgrades.md` |
| **Script** | `scripts/observe.sh` — collects the facts for phase 1 of the loop |

69 skills: 53 wondelai (pinned `436074a`) + 13 from the Hermes skill library + 3 new (router, loop, security).

## The loop

```
0 ledger ──► 1 observe ──► 2 rank ──► 3 PRD ──► 4 build ──► 5 verify ──► 6 measure ──► 7 record ──┐
                ▲                                                                                    │
                └────────────────────────────────── 8 repeat ◄──────────────────────────────────────┘
```

One change per cycle. Gates (typecheck · lint · test · build) never weakened. Every cycle leaves a row in
`docs/upgrades.md` so the next cycle starts from evidence instead of memory.

## Engineering disciplines (the code-quality half)

| Situation | Skill |
|---|---|
| any coding task — write, fix, refactor, review, pick a dependency | `ponytail` (lite · full · ultra) — the smallest change that fully solves it |
| a behaviour change | `test-driven-development` — RED → GREEN → REFACTOR |
| a bug you don't understand yet | `systematic-debugging` — 4 phases before touching code |
| before commit / merge | `requesting-code-review` (security scan, gates, auto-fix) then `simplify-code` (4-agent cleanup of the recent diff) |
| an idea that needs a cheap proof | `spike` — throwaway experiment |
| how big the codebase is, where the LOC went | `codebase-inspection` (pygount) |
| is it ready for real users? | `production-readiness-audit` |
| did the change actually land in production? | `production-deploy-verification` |
| codebase grown slow and tangled | `architecture-optimization` (journey: architecture + code quality + performance) |
| pick the architecture before building | `design-code-architecture` (journey) |
| aged codebase, debt paid down in place | `remove-technical-debt` (journey) |
| docs a reader can follow | `technical-documentation` |
| scalability: data, queues, partitions, failures | `ddia-systems`, `system-design` |
| perceived speed in the browser | `high-perf-browser` |
| exploratory QA of the running app | `dogfood` |
| Node debugging with breakpoints | `node-inspect-debugger` |
| a change touching auth, money or user data | `security-practices` |
| SaaS multi-tenancy: subdomains + RLS | `multi-tenant-subdomain-saas` |
| prototype → real DB and API | `mvp-fullstack` |

## Using it

**Hermes** — the global library is installed; skills load by name. Say *"use diogo-harness"* to route, name a
skill (e.g. *"use improve-app"*) to run it, or *"run a recursive-upgrade cycle on <repo>"*.

**Any agent (Claude Code, Codex, Cursor, Hermes)** — agentskills.io layout at the repo root:

```bash
npx skills add diogoparente/harness --all --global
```

**In a repo** — copy the templates once, then let the loop run:

```bash
cp templates/repo-brief.md <repo>/AGENTS.md        # fill the <…> bits, keep ≤150 lines
cp templates/docs/upgrades.md <repo>/docs/upgrades.md
scripts/observe.sh <repo>                          # phase 1 snapshot
```

**Scheduling** — any cron/scheduler can run: *"recursive-upgrade: run one cycle on <repo>"* daily or weekly.

## Folder map

```
diogo-harness/       router skill (custom)
recursive-upgrade/   loop skill (custom)
<53 wondelai dirs>   copied from wondelai/skills @ 436074a
<13 hermes dirs>     from the Hermes skill library (ponytail, tdd, systematic-debugging, …)
security-practices/  custom security checklist
templates/           repo-brief.md, docs/prd.md, docs/upgrades.md
scripts/observe.sh
LICENSE, NOTICE.md
```

## Licence

MIT. The copied skills keep their origination: wondelai skills © Wondel.ai sp. z o.o. (see `LICENSE`,
`NOTICE.md`), the Hermes-library skills are MIT (Hermes Agent / obra superpowers / gsd-build). The custom
skills, templates and script in this repo are original.
