# Proving the datastore works in production

Companion to `marketing-site-teardown/references/store-data-layer.md`, which owns the **design** of the
data layer (schema, order snapshots, guarded stock updates, admin auth). This file owns the part that
bites at deploy time: proving the production driver actually connects and that the build never needed it.

## The one fact that decides the platform

Serverless runtimes (Vercel, Netlify, Lambda) have **no persistent disk** — read-only filesystem plus an
ephemeral `/tmp`. A SQLite file there accepts one write and loses it on the next invocation, and nothing
in a typecheck, a build or a local smoke catches it. If the user's plan says "local SQLite file" and
also "deploy today", those two are in conflict: raise it **before** the build starts, with the mechanism
and the three ways out (hosted Postgres / Turso-libSQL / a volume host such as Railway or Fly), and let
them choose. Discovering it after the code is written and switching the dialect unilaterally turns a
five-minute question into a rework and a broken agreement.

## The hosted driver is the branch that never ran

Local file drivers (PGlite, SQLite) run in every test; `pg` + `DATABASE_URL` runs for the first time in
production unless you make it run locally. Stand up a real Postgres and put the whole app through it,
not just a `select 1`:

```bash
brew install postgresql@16
LC_ALL=C LANG=C initdb -D "$TMPDIR/pgtest/data" -U postgres --auth=trust --locale=C --encoding=UTF8
pg_ctl -D "$TMPDIR/pgtest/data" -o "-p 5433" -l "$TMPDIR/pgtest/log" start
createdb -h 127.0.0.1 -p 5433 -U postgres atv

DATABASE_URL=postgres://postgres@127.0.0.1:5433/atv npm run db:migrate
DATABASE_URL=postgres://postgres@127.0.0.1:5433/atv npm run db:seed     # twice: idempotency
DATABASE_URL=postgres://postgres@127.0.0.1:5433/atv npm run smoke      # the app's own suite
```

- `initdb` fails with `invalid locale settings` in a tool shell where `LC_ALL` is unset — export it and
  pass `--locale=C --encoding=UTF8` rather than fighting the cluster later.
- Run the app's **existing** end-to-end suite with `DATABASE_URL` set; it is the only thing that
exercises transactions, `RETURNING`, `timestamptz` and CSV export through the new driver.
- Afterwards `pg_ctl stop` **and** start the app with the variable unset
  (`env -u DATABASE_URL npx next start -p 3011`): an exported `DATABASE_URL` leaking into the next local
  server makes it depend on a stopped database while still looking like a working app.

## Two deploy-time preconditions this creates

- **`next build` must not need the database.** Every route that reads it declares
  `export const dynamic = "force-dynamic"` (or `revalidate = 0`), so the build during deploy never opens
  a connection; edits call `revalidatePath` on the routes they change. Prove it by building with
  `DATABASE_URL` unset.
- **Ship a health route that names the live driver.** `{"status":"ok","driver":"pg","latencyMs":4}` on
  success, `503 {"reason":"database_not_configured"|"database_unreachable"}` otherwise, never the URL.
  It is the one probe that separates "the new build is serving" from "the new build is serving with no
  database" — pages returning 200 cannot tell you that, and a cold Neon query measured ~370 ms against
  single-digit ms locally, so quote latency with its driver.

## TLS to a hosted Postgres

`node-postgres` does not reliably translate `sslmode` from the connection string, and Neon's strings ship
`sslmode=require&channel_binding=require`. Decide it in code instead of hoping:

```ts
function needsTls(url: string) {
  if (/[?&]sslmode=(require|verify-ca|verify-full)/.test(url)) return true;
  try { return !/^(localhost|127\.0\.0\.1|::1)$/.test(new URL(url).hostname); } catch { return true; }
}
new Pool({ connectionString: url, max: 5, ...(needsTls(url) ? { ssl: { rejectUnauthorized: true } } : {}) });
```

Keep `rejectUnauthorized: true`; the `pg` deprecation warning about `sslmode` semantics is cosmetic, and
silencing it by disabling verification trades a log line for a real MITM hole. Use the **pooled** Neon
host (`-pooler`) so short-lived functions do not exhaust connections.
