# harness

Diogo's agent harness: a curated slice of [wondelai/skills](https://github.com/wondelai/skills) re-cut around
one loop that keeps making the SaaS portfolio better, one verified change at a time.

**Who it is for.** A senior engineer who is also a solo founder: TypeScript, Next.js 16, Postgres + Drizzle,
better-auth, bun; products ourday.io, Slottie, gbr, Lusit; coding delegated to the `omp` CLI; PRD first,
gates that are never weakened, evidence after every change.

## What is in the box

| | Skills |
|---|---|
| **Router** (custom) | `diogo-harness` — the map: which journey or framework to load for a task, and the house rules |
| **Loop** (custom) | `recursive-upgrade` — the cycle: observe → rank → PRD → build → verify → measure → record → repeat |
| **Journeys** (wondelai) | `create-app`, `improve-app`, `grow-app`, `improve-code-quality`, `conversion-optimization` |
| **Frameworks** (wondelai) | the 33 skills those journeys orchestrate (jobs-to-be-done, ux-heuristics, clean-code, refactoring-ui, cro-methodology, …) |
| **Judgment** (wondelai) | `obviously-awesome`, `mom-test`, `monetizing-innovation`, `one-page-marketing`, `harness-audit` |
| **Templates** | `templates/repo-brief.md` (copy to `<repo>/AGENTS.md`), `templates/docs/prd.md`, `templates/docs/upgrades.md` |
| **Script** | `scripts/observe.sh` — collects the facts for phase 1 of the loop |

43 skills copied verbatim from wondelai/skills (pinned commit `436074a`) + 2 new ones.

## The loop

```
0 ledger ──► 1 observe ──► 2 rank ──► 3 PRD ──► 4 build ──► 5 verify ──► 6 measure ──► 7 record ──┐
                ▲                                                                                    │
                └────────────────────────────────── 8 repeat ◄──────────────────────────────────────┘
```

One change per cycle. Gates (typecheck · lint · test · build) never weakened. Every cycle leaves a row in
`docs/upgrades.md` so the next cycle starts from evidence instead of memory.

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
<43 skill dirs>      copied from wondelai/skills @ 436074a
templates/           repo-brief.md, docs/prd.md, docs/upgrades.md
scripts/observe.sh
LICENSE, NOTICE.md
```

## Licence

MIT. The copied skills are © Wondel.ai sp. z o.o. (see `LICENSE`, `NOTICE.md`). The custom skills, templates
and script in this repo are original.
