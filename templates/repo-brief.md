# Repo brief — copy to `<repo>/AGENTS.md`

<!-- Fill the <…> bits and keep it ≤150 lines — the harness audit penalises padded briefs. -->

## Commands (the gates)

| gate | command |
|---|---|
| install | `bun install` |
| typecheck | `bun run typecheck` |
| lint | `bun run lint` |
| test | `bun test` |
| build | `bun run build` (dev server stopped) |
| dev | `bun run dev` → http://localhost:3000 |

Gate rules: run typecheck · lint · test · build before claiming done and report the exact numbers
(N pass / N skip / N fail). Never weaken a gate to go green — no skipped tests, no `--no-verify`, no disabled
rules; fix the cause or say plainly why it cannot be fixed now.

## Invariants

- <stack: Next.js 16 App Router · TypeScript · Postgres + Drizzle · better-auth · Tailwind>
- Routes and identifiers in English; UI copy in <pt-PT | en>.
- Money in cents (integers, never floats).
- Never commit secrets; never print credentials, tokens or connection strings.
- Responsive: `document.documentElement.scrollWidth === clientWidth` at 375 / 768 / 1440.
- <product invariant — the one thing that must never break>

## Workflow

1. Read `docs/prd/<slug>.md`; if it does not exist, write it first (problem, evidence, scope, out-of-scope,
   acceptance criteria, metric). A PRD over ~1 page is a plan to cut.
2. Branch `feat/<slug>` or `fix/<slug>` from `main`.
3. Coding is delegated to the `omp` CLI (see the `omp` skill): hand it the PRD and the gates; it must not
   change the gates.
4. Verify independently: re-read the diff, run every gate yourself, check each acceptance criterion on the
   running app.
5. Commit messages in Portuguese: `tipo(âmbito): …`; one concern per commit.
6. Record the cycle in `docs/upgrades.md` when it came from a recursive-upgrade cycle.

## Definition of done

- [ ] PRD acceptance criteria checked one by one
- [ ] all gates green, numbers reported
- [ ] responsive at 375 / 768 / 1440
- [ ] docs updated (PRD · readiness · upgrades)
