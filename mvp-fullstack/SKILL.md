---
name: mvp-fullstack
description: "Use when a prototype needs a real DB and API layer."
version: 1.0.0
author: Hermes Agent
license: MIT
metadata:
  hermes:
    tags: [fullstack, prototype, drizzle, neon, fastify, capacitor, api, seed, auth]
    related_skills: [solo-saas-portfolio, omp, marketing-site-teardown]
---

# From prototype to real backend

## When to use

A working front-end prototype (React/Vite, often wrapped in Capacitor) has to stop pretending: real
database, real auth, data that survives a restart and can be shown to a third party. Also the reverse
ask — "build the MVP for this idea" — where the same order applies from an empty repo. Not for
picking the idea (`solo-saas-portfolio`) and not for the UI-only phase.

## Rules that shape every build

1. **Routes in English, always.** `/admin`, `/admin/team`, `/admin/records`, `/v1/admin/*`. The UI copy
   stays in the product's language (pt-PT); the URLs never do. Portuguese route names leak from earlier
   code and then spread through every new file — when you find `/gestao`, `/painel`, `/equipa`, rename
   them in the same pass, update the PRD/prompt/README references, and re-run the suite.
2. **Keep a no-backend mode.** The client reads `VITE_API_URL`; with it unset the app boots from a local
   seed on `localStorage`. Both modes are gates: a prototype that only runs with a database and a
   running server can no longer be demoed, and the demo mode is what lets the UI be reviewed on its own.
3. **The server is the authority.** Timestamps, seals, totals and working-day counts are computed
   server-side. The client sends an intent plus ids it generated; it never decides what the record says.
4. **Evidence tables are append-only** (schema, seal, corrections, verification:
   `references/evidence-ledger.md`). No UPDATE, no DELETE in application code; a correction is a new row
   pointing at the original, plus an audit entry.
5. **Every write from a queue is idempotent** by a client-generated id: `unique (subject_id, client_id)`,
   and a repeat returns the stored row with `200` instead of inserting. This is what makes an offline-first
   client safe, and it costs one index.
6. **Build the stack the person names, and copy architecture rather than code.** "Use project X as a base"
   plus a named stack means the conventions (workspaces, `packages/db`, seed, gates) travel and the code does
   not — say which part came from where. **When the named stack is looser than the framework — "better-auth,
   tanstack router, vite, react, postgres" — confirm Next.js before writing a line**, because Diogo's product
   apps are Next (Slottie, Ourday) and a framework swap rewrites the entire web layer: routes, data access,
   every write. Default a *new* product app to Next.js App Router; take the Vite/TanStack variant only when
   he names it and keeps naming it after the question. Keep `packages/db` and `packages/auth`
   framework-agnostic (they depend on no router and no server), which is what makes the swap a one-afternoon
   job instead of a rewrite.
   - Next.js App Router: `references/next-app-router-better-auth.md`.
   - Bun + Vite/TanStack Router + Hono variant: `references/vite-tanstack-better-auth.md`.
7. **Auth scope is a product decision, so settle it before wiring screens.** The default is *public read,
   private write*: a stranger can see the catalogue and a course, only an account can enrol, post or
   comment. Close the whole app only when the ask is explicit, and then say what it costs — a login wall
   leaves nothing for search engines to index, which for a product that sells a course is a revenue
   decision, not a technical one. When it is closed, put the check in the layout of a route group
   (`app/(app)/layout.tsx` → `redirect("/login")`) so every route added later is private by default,
   rather than repeating `getSession()` in each page and waiting for one to forget it. See
   `references/next-app-router-better-auth.md` → "Making the app private".
   When the product also sells, a closed app and an indexable landing are not in conflict: split into two
   route groups — a public `(marketing)` group serving `/` (static) and a private `(app)` group carrying the
   product routes, with login/signup as the only other public pages. The gate then covers the product
   without taking the sales page out of search. Say which group a new screen belongs to in the same breath
   as the route name; a page dropped in the wrong group is either invisible or wide open.

## Order of operations

1. **Schema first, in Drizzle, on the real database.** Write `server/schema.ts`, `drizzle-kit generate`,
   commit the generated SQL. Never hand-edit a migration after it has run.
2. **Migrate, then seed, as two separate scripts** (`db:migrate`, `db:seed`). The seed must be
   re-runnable and must report what it created (`+ 3 employees`, `+ 504 records`, `+ 0` on the second run).
3. **API next**, one `app.ts` with a `buildApp()` factory: tests use `app.inject()` with no port, the
   server entry just listens. Add `requireEmployee` / `requireManager` helpers that resolve the session
   and return the row, so no handler re-implements auth.
4. **Client adapter last**: one `src/lib/api.ts` with a thin `request()` (bearer + cookie, typed errors
   carrying a stable `code`, `code === 'network'` to fall back to the queue) and a store that switches
   between API and demo mode. `syncPending()` drains the queue oldest-first and replaces each local
   record with the server copy.
5. **Prove the user path in a browser**, then run the gates. A `curl` battery is necessary and not
   sufficient: probe more than one month, one record kind and one account.

## Pitfalls

- **Never build a date bound by string concatenation.** `${month}-31` fails on September, April, June and
  November (`date/time field value out of range`) and silently excludes days in February. Bound by
  `>= 'YYYY-MM-01' AND < 'YYYY-(M+1)-01'` — and add a regression case for a 30-day month and February.
- **Seed over a network is not a local insert.** ~1 000 single-row inserts against a hosted Postgres
  blow through a 7-minute timeout; batch 250 rows per statement and compute the hash chain in memory
  first (it is deterministic). Same for fixtures: one multi-row `insert … onConflictDoNothing`.
- **Test teardown must delete its own fixtures only.** A `delete from companies` sweep wipes the demo
  seed the user is looking at. Track the fixture ids and delete by id, children first (records, audit,
  sessions, shifts, leaves, company).
- **`pool.end()` twice throws** `Called end on pool more than once` when a Fastify `onClose` hook closes
  it and the test's `after()` closes it again. Let one owner close it.
- **A NodeNext server tsconfig fights const-enum packages.** `verbatimModuleSyntax: true` rejects
  `Algorithm` from `@node-rs/argon2`; set it `false` in the server config only. Keep `tests/**` out of
  the server `include` when tests import browser modules whose relative imports have no file extension.
- **Hash passwords with argon2id, store only `sha256(token)` for sessions, accept cookie *and* bearer**
  (the Cookie header is absent in the Capacitor WebView). Revoke by setting `revoked_at`, never delete.
- **Rate-limit the login route, then expect your own suite to trip it.** Vary `remoteAddress` per test
  and keep the deliberate 6th-attempt `429` as its own case.
- **Multi-tenant filters live in the query, not in the handler's head.** Every admin query filters by the
  session's `company_id`, and a foreign id answers `404`, not `403` — `403` confirms the row exists.
- **Counts rendered in the UI pluralise at 1.** `{n} comentários` prints "1 comentários" beside every
  single-item list, and the seed usually produces exactly one of something, so open that screen during the
  browser proof: `{n} {n === 1 ? "comentário" : "comentários"}`.
- **Sibling rows inserted in one statement have no `created_at` order.** `values([a, b, c])` stamps all three
  with the same `now()`, so `order by created_at` comes back in whatever order the planner chooses and the
  list reshuffles between reloads — a screenshot then disagrees with the next one. Give the table a
  `position` column, or order by a stable human key (`name`).
- **Env files are gitignored, so a second worktree has no database.** `.env.local` does not travel with a
  branch; anything that merges or checks out elsewhere needs it copied or the gates report the wrong thing.

## Gates

```bash
npm run typecheck                       # server config AND app config
npm run api:build && npm run build
NODE_ENV=test npm test                  # against the real database
npm run db:migrate && npm run db:seed   # both re-runnable; second seed reports +0
npm run db:verify                       # integrity of every chain
```

Then the browser proof: log in with a seeded account, create one record through the UI, and show the row
in SQL with both seals (`s1-` client, `sv1-` server) before saying it works. For the admin console, reload
each route as a full page load and check `scrollWidth - innerWidth === 0` at 390 px and at 1440 px — the
desktop widths catch overflow the phone viewport hides.

## Adding the admin console (second app, same bundle)

Splitting by `window.location.pathname` at the top of `App` works — `/admin/*` gets its own router,
the employee app stays router-less — but the two apps then share one module graph and one token.

- **The employee store must not initialise on admin routes.** A store that boots at import time from a
  stored token runs on `/admin` too: it requests the employee profile with a *manager* token, throws, and
  clears the token. The symptom is vicious — the first page you open looks fine (the manager app had
  already restored its session in memory) and every later full reload bounces to the login screen. Guard
  the store's init with `pathname.startsWith("/admin")`, and clear a stored token **only** on `401`,
  never on any error. The same rule covers boot: when the API is unreachable on a cold start, restore the
  last persisted snapshot and stay on the app instead of rendering the login — a hosted Postgres that is
  slow to wake otherwise signs the user out on every reload, and the offline queue becomes unreachable.
- **Verify every admin route with a full page load** (`goto_url` per path), not by SPA navigation.
  Client-side transitions keep in-memory session state and hide exactly the restore-session bug above; a
  child agent's smoke run navigates the way that works.
- **Screenshot only after the loading text is gone.** Against hosted Postgres each screen takes 1–2 s to
  fill; waiting a fixed 3–4 s captures "A carregar o painel…" and the evidence proves nothing. Poll
  `document.body.innerText` for the loading string, then capture.
- **A fragility the child discloses in its own report is a finding — fix it in the same pass.** "The API
  doesn't expose per-entity config so the UI hardcodes 22" costs one field on the collection endpoint and
  one test assertion; shipping it as a footnote in the UI is not an option in a compliance product.
- **Unknown paths need an explicit 404.** A path split that falls through to the main app renders the
  employee app for `/gestao` or any typo; guard `path !== "/"` and render a NotFound with a link home.

## Delegating the next phase

Once the API is green it is a closed surface: fence `server/**` and the tests in the child's prompt, hand
it the route convention as a binding line, and give it the seeded accounts to test against. See `omp` for
the dispatch, the worktree-safe merge, and the assumption that its report is only a claim.

## References

- `references/neon-cli-setup.md` — provisioning Neon with the `neon` CLI, where the env vars land, driver
  choice per runtime, and the traps (quoted values, pnpm lockfile, `--skill` vs `--no-agent-setup`).
- `references/evidence-ledger.md` — append-only records with a server-side hash chain: schema, seal
  format, corrections, verification endpoint, and what the seal does *not* prove.
- `references/vite-tanstack-better-auth.md` — the Bun-workspace + Vite/TanStack Router + Hono +
  better-auth + Drizzle skeleton: package layout, order of work, per-package installs, env loading, the
  two-schema migration reset, and 401-vs-500 error mapping.
- `references/next-app-router-better-auth.md` — the same product on Next.js 16 App Router: Server
  Components reading Drizzle directly, Server Actions for writes, better-auth's route handler, and the
  migration traps (`params` is a Promise, `serverExternalPackages`, per-package deps).
- `references/capacitor-shell.md` — wrapping the build for iOS/Android, the plugin/browser seam, safe
  areas and bearer sessions in the WebView.
