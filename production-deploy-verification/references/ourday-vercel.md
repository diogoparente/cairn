# Ourday (ourday.io) on Vercel — probe set and deploy facts

Project-specific companion to the class-level rules in SKILL.md.

## Host

`ourday.io` **308s to `www.ourday.io`**. Always probe `https://www.ourday.io/...`; an apex probe
returns the redirect for every path, so a table of identical 3xx codes on the apex means nothing.
`main` is the production branch; `vercel.json` runs `pnpm db:migrate` before `pnpm build`, so a
failed migration is a failed deploy.

## Probe set

```bash
# public page — 200 = deploy live AND registered in publicPaths
curl -s -o /dev/null -w "%{http_code}\n" https://www.ourday.io/<page>

# self-authenticating public API route — 401 is healthy (it checks its own credential)
curl -s -X POST -H 'content-type: application/json' -d '{}' \
  -w "\n%{http_code}\n" https://www.ourday.io/<api-route>

# OAuth start — read Location for provider, scopes and the redirect_uri actually sent
curl -s -D - -o /dev/null https://www.ourday.io/<oauth-start> | sed -n '1p;/^location:/Ip'

# leakage check on the rendered page
curl -s https://www.ourday.io/<page> | grep -oiE 'SECRET|access_token=[A-Za-z0-9]+'
```

`Location: /login?callbackUrl=…` is the Better Auth wall: the path is not in `src/proxy.ts`
(`publicPaths` for pages, `publicApiPaths` for APIs, enumerated per path — no prefixes except
`/api/auth`), or the previous build is still being served.

## Two databases: the repo `.env` is the DEV branch

The `.env` in the repo points at a **dev Neon branch** — it holds `repro-*@example.com` / temp-mail
test accounts and none of the real signups. Production is a different Neon branch whose string lived
only in the Vercel project. Before quoting any count as production, tell them apart:

```sql
SELECT count(*) FROM "user";
SELECT email FROM "user" ORDER BY created_at DESC LIMIT 5;   -- repro-*/example.com ⇒ dev branch
```

A PostHog event belonging to an e-mail absent from the connected database is the signal that you are
on the wrong branch, not that tracking is broken.

## Environment matrix for a deploy

| var | source | deploy value |
|---|---|---|
| `DATABASE_URL` | production Neon branch (not `.env`) | the prod connection string |
| `BETTER_AUTH_URL` | dev says `http://localhost:3000` | the live origin (`https://www.ourday.io`) — `FRONTEND_URL` derives from it, so a localhost value sends verification e-mails and callbacks nowhere |
| `BETTER_AUTH_SECRET` | `.env` | reuse; changing it invalidates existing sessions |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | `.env` `…_PROD` twins | live key and the live endpoint's signing secret |
| `STRIPE_PRO_*_PRICE_ID` | test-mode in `.env` | live-mode ids, see below |
| PostHog / Plunk / UploadThing / OpenRouter keys, `ADMIN_EMAILS`, `PLUNK_FROM_EMAIL` | `.env` | copy as-is |
| `CRON_SECRET` | absent | generate (`secrets.token_hex(32)`) |
| `NEXT_PUBLIC_POSTHOG_KEY` | `.env` | needs `--type config` — Vercel refuses a `NEXT_PUBLIC_` value that looks like a credential |

## Stripe: the price ids in `.env` are test-mode

Every `STRIPE_PRO_*_PRICE_ID` in the repo is a **test-mode** id; against the live key they 404, which
makes production checkout fail exactly like the historical `No such price: prod_…` errors. Live mode
has its own ids — match them by `(unit_amount, currency, interval)` from the test ids rather than
guessing, and note that a *product* id (`prod_…`) is not a price id (that was the original bug):

| var | $ | live id |
|---|---|---|
| `STRIPE_PRO_MONTHLY_PRICE_ID` | 1000 / month | `price_1U8jvpFDmG8JBpxkyqgUETB9` |
| `STRIPE_PRO_YEARLY_PRICE_ID` | 9600 / year | `price_1UA5vUFDmG8JBpxkjyOHg0KK` (a duplicate older 9600/yr price also exists) |
| `STRIPE_PRO_FOUNDING_MONTHLY_PRICE_ID` | 600 / month | `price_1UAWBqFDmG8JBpxkXSIBdJiA` |
| `STRIPE_PRO_FOUNDING_YEARLY_PRICE_ID` | 5800 / year | `price_1UAWBuFDmG8JBpxk9Cyf8qi6` |

Discover them with the live key: `GET /v1/prices?limit=100&active=true&expand[]=data.product`,
`GET /v1/products`, `GET /v1/webhook_endpoints`. There is **one** live endpoint,
`https://www.ourday.io/api/billing/webhook`, subscribed to `checkout.session.completed`,
`customer.subscription.updated`, `customer.subscription.deleted` — exactly the three the route handles.
Because the endpoint URL is pinned to the apex host, a purchase made on any other host (a
`*.vercel.app` deployment) charges the card and never activates the plan. Do not hand out a
`*.vercel.app` link for real use while the domain is elsewhere.

## Deploy project

Scope `diogoparente1`, project `ourday`, stable host `ourday-diogoparente1.vercel.app` (plus
`ourday-phi.vercel.app`). **`ourday.vercel.app` is a stranger's unrelated app** — always confirm the
served `<title>` before treating a host as ours. `.vercel/project.json` holds the ids the REST patches
in `references/vercel-cli-deploy.md` §3/§6 need.

The domain's DNS is at **Spaceship** (nameservers `launch1/launch2.spaceship.net`), not at Vercel: an
apex `A` and the `_vercel` TXT proofs plus a `www` CNAME are registrar edits, and the DNS page sits
behind a Cloudflare "Verify you are human" check, so hand the record table over or use a Spaceship API
key rather than driving the UI.

## Meta / Threads review surface

The reviewer-testable surface lives at `/threads-review` (+ `/threads-review/data-deletion`, the URL
Meta requires). Truths worth knowing before touching it:

- Its routes derive `redirect_uri` from the **request origin**, so production asks Meta for
  `https://www.ourday.io/api/threads/oauth/callback`. The dashboard must have that `www` string
  registered — the apex form will fail at the authorize screen.
- `THREADS_APP_ID` is provable from outside (it appears as `client_id` in the authorize redirect);
  `THREADS_APP_SECRET` and `THREADS_SESSION_SECRET` are not — they need one real sign-in.
- All three are `.optional()` in `src/lib/env.ts`, so a half-configured deploy still renders the page
  and fails only when someone signs in.
- Meta credentials for the same app already exist on this machine in the marketing bot's profile
  env file. Read **key names only** (`grep -oE '^[A-Z_]+' <env>`); the app id has to come from the
  Meta dashboard.
- Pre-approval, keyword search returns only the signed-in user's own posts. That is the expected
  state, not a bug, and a screencast of the intended post-approval behaviour is the mitigation.
