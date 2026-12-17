# Neon connection strings

Copy the **pooled** string (`-pooler` in the host, e.g.
`ep-xxxx-pooler.c-8.eu-central-1.aws.neon.tech`) for serverless runtimes: unpooled connections from many
short-lived functions exhaust Neon's connection limit.

- The string usually ends `?sslmode=require&channel_binding=require`. `pg` 8.x accepts it, prints a
  loud deprecation warning about `sslmode` semantics, and **still needs an explicit
  `ssl: { rejectUnauthorized: true }`** — that is verified working against Neon PostgreSQL 18.
- Silence the warning only by intent (`uselibpqcompat=true` keeps libpq semantics); do not "fix" it by
  downgrading to `rejectUnauthorized: false`, which trades a cosmetic message for a real MITM hole.
- Region matters for latency: put the database in the same region as the functions (`fra1` /
  `eu-central-1` for Portugal), and set the host region explicitly in the deploy config.
- A first cold query against Neon measured ~370 ms from a laptop in Europe; a local file store answered
  in single-digit ms. Say which one a latency number came from before quoting it.
- If the pooled host refuses the connection, try the direct host — but fix the pooling, do not abandon it.
- **Migrations run on the direct host; the app runs on the pooled one.** A transaction-mode pooler can
  break multi-statement DDL and advisory locks, so `drizzle-kit migrate` / `prisma migrate` / a seed
  script should use the host without `-pooler` while the runtime keeps the pooled string. Two variables
  is the honest setup (`DATABASE_URL` pooled, `DIRECT_URL`/`MIGRATE_URL` direct); a single string means
  one of the two is wrong.
- **Cap the pool for serverless.** A Node driver default of 10 connections per invocation multiplies by
  every concurrent lambda and hits Neon's limit long before it helps; set the pool max to 2–3 (env-driven,
  e.g. `DB_POOL_MAX`) and keep a larger value only for a long-running process.
- **The free plan suspends an idle project.** The first request after a quiet period pays a cold start of
  seconds and can time out a health probe that was fine minutes earlier; warm the URL before a demo, and
  do not read that first slow response as a regression.
- **A password pasted into chat is compromised.** Move it to a `600` file outside the repo, use it from
  there, and list rotation as a follow-up the owner must do in the Neon console — the transcript outlives
  the demo.
