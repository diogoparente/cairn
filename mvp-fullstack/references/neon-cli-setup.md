# Provisioning Neon with the `neon` CLI

## Get the CLI

```bash
npm view neon name version repository.url    # confirm it is neondatabase/neon-pkgs first
npm i -g neon@latest
neon --version
```

`neon` is the agent-oriented CLI (`bin: neon`), not the older `neonctl`. If a global install is
undesirable, `npx neon@latest <cmd>` works for one-offs.

## Authentication

The first command that needs the API prints an OAuth URL and blocks, then reports
`Auth complete (profile DEFAULT)`. Credentials persist under the user's profile, so it happens once.
`-y` **never opens a browser** — it assumes an existing session and fails fast otherwise. If a login is
needed, run one interactive command, let the user finish in the browser, then continue with `-y`.

## Link and provision

```bash
neon init -y --org-id <org-id> --project-id <project-id> --branch production --services postgres
neon config plan        # what the branch policy would change
neon deploy            # apply it (alias of `config apply`) and re-pull the env vars
```

`init` writes `neon.ts` (the policy), links the directory (`.neon`), installs `@neon/config` +
`@neon/env`, and pulls into `.env.local`:

- `DATABASE_URL` (pooled host, `-pooler`), `DATABASE_URL_UNPOOLED` (direct), `NEON_BRANCH`.

`deploy` printing "No changes — branch … already matches the policy" is success, not a no-op error. The
equivalent proof on the data side is a second `db:seed` that reports `+0`.

## Traps

- **`.env.local` values are quoted** (`DATABASE_URL="postgresql://…"`). Strip them before feeding one to
  `psql`: `psql "$(grep '^DATABASE_URL=' .env.local | cut -d= -f2- | tr -d '\"')"`.
- **`init` uses pnpm when it is present**, adding `pnpm-lock.yaml` beside an existing `package-lock.json`.
  Harmless, but it is a second lockfile — consolidate or say so explicitly.
- **`--skill` cannot be combined with `--no-agent-setup`** (rejected), and `--agent` only accepts
  claude-code / codex / cursor / gemini-cli / windsurf / zed / opencode … Hermes is not on the list, so
  these skills cannot be installed for this agent — read the docs instead of forcing it.
- **Never commit the connection string.** `.env.local` in `.gitignore`, `.env.example` with placeholders.
  A git worktree holding another branch has no `.env.local`: copy it before running any gate there.
- `pg` warns that `sslmode=require` is treated as `verify-full` before v9 — noise, not an error; do not
  "fix" it with `sslmode=disable`.

## Driver choice

| Runtime | Driver |
|---|---|
| Long-running Node (Fastify, Express, worker, container) | `pg` + `drizzle-orm/node-postgres`, pooled URL |
| Serverless / edge (Vercel functions, Workers) | `@neondatabase/serverless` + `drizzle-orm/neon-http` |

Decide from the deploy target, not taste. Keep the pool and the `db` export in one module so the swap is a
single file; schema and routes stay untouched.

## Verify before building on it

```bash
psql "$URL" -c "select version(), current_database(), current_user;"
npm run db:migrate && npm run db:seed && npm run db:seed   # second run must report +0
npm run db:verify                                        # integrity of every chain
```
