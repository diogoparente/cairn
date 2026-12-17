---
name: production-deploy-verification
description: "Use when a change must be verified in production."
version: 1.0.0
author: Hermes Agent
license: MIT
platforms: [linux, macos, windows]
metadata:
  hermes:
    tags: [deployment, vercel, production, verification, oauth, http-probing]
---

# Verifying a change in production

## When to Use

Use when someone says a change is merged / deployed / "in prod", asks what to do next after a
deploy, or when a live URL must be checked against code you cannot run locally. Not for local test
runs (that's the repo's own gates) and not for hunting unknown bugs (that's `dogfood`).

## Rule zero: a merge is not a deploy, and a deploy in flight serves the OLD build

While a deployment is building, the live host answers with the **previous** release. The symptom is
indistinguishable from a genuinely broken change: a page the new code made public still bounces to
the login wall, a new API route still 404s or redirects, a new env var appears unset.

- **Probe twice, a minute or two apart, before believing a failure** — and when someone says they
  *just* merged, assume a deploy is in flight until two identical probes say otherwise.
- **Never report "production is broken" from a probe taken during a possible deploy.** State the
  evidence together with its limit ("the previous build is still being served") and re-check, or ask
  whether the deploy finished. Concluding a code bug from an in-flight deploy wastes the whole
  diagnosis and misleads the person who has to act on it.
- **Poll for a marker only the new build can serve.** A probe whose marker already exists in the
  previous release — a slug, a page title, a header shared by both versions, an idea id — passes
  against the stale deploy and reports success on a page that never changed. Choose a string unique
  to the new content (a new column header, a new sentence, a new route) and poll for that; an
  automated publisher reusing a stable marker will keep printing `PUBLISHED` through a deploy that
  has not landed.

## Procedure

1. **Resolve the canonical host before probing anything.** Many apps redirect apex → `www` (or the
   reverse) with a 308/301. If every unrelated endpoint returns the *same* 3xx, you are talking to
   the redirector, not the app — that is a host artifact, not a verdict. Probe the host the app
   actually serves from, and note which redirect it came from.
2. **Verify the deployed code, not the PR state.** A PR that reads as merged can still have lost a
   hunk to conflict resolution:
   ```bash
   git fetch origin --quiet
   git log --oneline origin/main -3                 # did the merge land
   git merge-base --is-ancestor <sha> origin/main   # is the commit an ancestor
   git show origin/main:<path> | grep <marker>      # is the hunk in the merged TREE
   ```
   Only after the tree is confirmed do you have grounds to blame the deploy or the environment.
3. **Probe the public surface unauthenticated.** For each path, the healthy result *is* the evidence:

   | Probe | Healthy | A login redirect instead means |
   |---|---|---|
   | Public page (GET) | 200 | path missing from the auth-proxy allowlist, or old build still served |
   | Self-authenticating API route (POST) | 401 / 403 | the proxy is gating it before the route can check its own credential |
   | OAuth / SSO start route (GET) | 307 → provider | same as above |
   | Served HTML grep for secret-ish patterns | empty | — (any hit is a leak, stop and report) |

   Read the `Location` header of the 3xx, don't just record the code: it names the provider, the
   scopes, and the exact `redirect_uri` the deployment is sending.
4. **Separate what is provable from outside from what is not.** A client id / public key shows up in
   the authorize redirect; the client **secret** is only exercised by a real code→token exchange, and
   a session-sealing secret only by a completed sign-in. Say plainly which parts remain unverified
   and what single manual run would exercise them — never imply the whole flow is verified because
   the page renders.
5. **Check the deploy's own preconditions**: build-time steps in the deploy config (migrations,
   codegen) fail the deploy rather than the build; env changes on most hosts (Vercel included) apply
   only to a **new** deployment, so adding a variable without redeploying changes nothing. Confirm the
   build does not need the database (a route that reads it must be `force-dynamic`), and probe a
   health route that names the live datastore driver — `{"driver":"pg"}` proves the new build found
   its database, which no number of 200s on pages can. Exercise one **write** end-to-end as well (a
   real checkout or insert), read the row back through the host's own client, and say what you did
   with it: a health route proves reachability, never that the migration ran or that the write path
   works.

- **A platform limit that voids an approved decision is a decision point, not a quiet fix.**
  Serverless runtimes have no disk, so an approved SQLite file cannot live there — that is a
  re-architecture, not a detail. Swapping in managed Postgres on your own initiative produces
  "weren't we going to use SQLite?" after the work is done, however real the constraint. Stop at the
  limit and put the option table in front of the user with cost and time before writing code: remote
  SQLite over libSQL/Turso (same dialect, still Vercel), a real `.db` on a volume host such as Railway
  or Fly (a few €/month, gives up Vercel), or managed Postgres (fastest, changes the dialect). Name
  which of *their* constraints each one breaks, then build the one they choose.

Choosing the datastore itself is decision work that belongs *before* the first deploy: serverless
runtimes have no persistent disk, so a SQLite file is not an option there. See
`references/serverless-datastore.md` (Neon / Turso / volume-host table, the PGlite local-mirror recipe,
the TLS pitfall, and how to prove the hosted driver locally first) and
`references/neon-connection-strings.md` for the connection-string specifics.

Vercel CLI mechanics — upload rules (`.vercelignore` vs `.gitignore`), the framework-vulnerability
deploy gate, the protection wall and its bypass, stable aliases, **rebuilding a lost project from
scratch and cutting a domain over to it**: `references/vercel-cli-deploy.md`.

## Answering "what do I need to do next?" after a merge

Lead with the **ordered action list**, not the investigation: number the steps, order them by what
unblocks the most, and one line each. Put the verification evidence in a short table above or below
it, never woven through it. Flag explicitly (a) anything unverifiable from where you sit, and (b)
anything that is silent until a human or an external reviewer hits it — those are the items worth
acting on first. If a step needs the user's credentials or a dashboard you cannot reach, say so as
its own line rather than implying you checked it.

## A status line is not proof of the side effect

The same discipline covers anything automated you commissioned — a scheduled routine, a background
process, a deploy hook. A command reporting success ("ran now", "succeeded", exit 0) means the
trigger was accepted, not that the run finished or delivered.

- **Check the durable record *and* the artefact**: a terminal success state in the run store plus the
  output the run was supposed to produce (digest, report, log). Either one alone is a half-answer.
- **A record left `running`/`unknown` after its owning process exited means the run was orphaned**
  and delivery is unknowable, even though the invocation printed success. Re-fire it and say what
  happened; do not report it as done.
- **Fire long runs detached from your own process** (background + persist across turn end) so your
  turn finishing cannot orphan them, and verify from the destination side — read the chat, file, or
  endpoint the human will actually look at.

## A local command can be a production write

A repo's `.env` is not a localhost promise. `pnpm db:migrate`, `db:seed`, `db:push`, a fixture loader, a
stray `--prod` — they act on whatever the connection string names, and pointing development at a hosted
database is common enough that "the repo's own script" proves nothing about the target. Before running
anything that writes:

- **Read the host, never the whole URL** (`sed 's|.*@||;s|/.*||'`): enough to judge the target without
  putting a credential in the transcript.
- **`vercel env run -e production` inherits the repo's local `.env`, so the value reaching your command
  can be the dev one.** The CLI prints `Loaded env from .env.local / .env` and injects those files, and
  a *sensitive* variable cannot be pulled (it comes back as a placeholder) — so a `DATABASE_URL` sitting
  in the local file silently wins. Print the host of the injected string
  (`echo "$DATABASE_URL" | sed -E 's|.*@|***@|'`) and compare it with the dev host **before** running
  migrate/seed: a migration aimed at production that lands on the dev branch is a false "ready" plus
  real damage to the wrong database. `process.loadEnvFile()` does not override variables already in the
  environment, so an injected value would win if the CLI supplied it — the absence is exactly what lets
  the local file win, which is why it must be checked rather than assumed. When a project's credentials
  really are sealed, the honest sequence is: deploy the code with the feature flag off, give the owner
  the one-line migration to run with the dashboard's own copy of the connection string, and say which
  single step still blocks the flag.
- **A repo's `.env` is the *dev* file, and a deploy's env is not.** Copying it to the host ships
  `localhost` origins and test-mode keys that fail silently in production: a `BETTER_AUTH_URL` of
  `http://localhost:3000` makes every verification e-mail and auth callback point at nothing, and a
  `sk_test_` key with test-mode price IDs turns production checkout into a 404 on a price nobody has.
  Classify each value before it goes up — same key, different target — and derive the public origin
  from the host's own stable domain rather than the repo's dev URL. When the same file also holds a
  `_PROD` twin of a key, that twin is the one the deploy wants under the un-suffixed name.
- **A remote host that you pointed a dev script at is a production write you must not run** — report it.
  But when the user hands you the production URL *for the purpose of deploying*, running migrate + seed
  **is** the job: state as its own line what it will create (tables, seed rows, the first admin), run it,
  then read the row counts back as evidence. The prohibition is against silent retargeting, not the task.
- **A migration that drops, renames or backfills anything is the user's moment to choose**, not yours;
  and say plainly which migration is still pending, because a deploy applies it for them whether or not
  anyone reviewed it here.
- **No local database also bounds what you can verify.** A screen that needs auth needs data, so an
  unauthenticated render or a component test is the ceiling for that change. State that limit explicitly
  rather than letting a passing test imply you looked at the running app — an unreported ceiling reads as a
  clean bill of health.

## Exercising a flow you cannot log into

A change behind sign-in — let alone behind e-mail verification — cannot be exercised from `curl`.
Two ways in that work, and the one that does not:

- **Dev/local: seed a credential account, then use the real form.** Insert the user row plus an
  `account` row with `provider_id: 'credential'` and a password produced by the framework's own hasher
  (`hashPassword` from `better-auth/crypto`), then sign in through the login page — the session, cookie
  and redirect are all the app's own. **Do not forge the session cookie** by HMAC-ing a token with the
  auth secret: the signed-cookie format is internal (`<token>.<sig>` over a specific payload) and a
  wrong guess fails as a silent login bounce, which reads like an auth bug.
- **Prod: sign up with a throwaway address, then flip one row.** Use a reserved domain you don't mind
  bouncing (`…@example.com`), create the account through the real signup form, then set
  `email_verified = true` for that single row and log in normally. Verification links are often
  stateless JWTs, so `verification` may hold **no row at all** — there is nothing to recover from the DB,
  and the mail cannot be read. Before bypassing, prove the gate works: an unverified login must be
  refused.
- **Clean up through the app's own route**, not SQL: calling `DELETE /api/account/delete` (or its
  equivalent) both removes the data and exercises a destructive path the gates never touch. Then prove
  the public artefact is gone — the wedding/site URL must 404 — and say in the report which single flag
  you flipped and why, so nobody reads it as "the verification flow was verified".

## Pitfalls

- **A skipped deploy is not a deployed commit.** Every pipeline with a path filter — Railway watch
  patterns, Vercel's ignored build step, Netlify's `ignore`, a GitHub Actions `paths:` filter — will
  happily record a deployment and then not build it. The record reads `SKIPPED` (or "no changes"), the
  previous release keeps serving, and a manual redeploy *does* build, so the symptom is a site that
  never updates while the dashboard looks healthy. After any change to deploy configuration, assert the
  commit-backed deployment is `SUCCESS` and that the live page carries a string only that commit has;
  read the deployment's own metadata for the settings it actually used (Railway exposes the applied
  `serviceManifest` in the deployment record). Watch patterns are the usual culprit: `/**` matched
  nothing on Railway while `**` watched the repository, and only the deployment metadata showed it.
- **"The deploy succeeded" and "the migration ran" are two different claims.** A config-as-code
  pre-deploy step (`railway.json` → `deploy.preDeployCommand`, `render.yaml`, `app.json`) can be ignored or
  superseded by the platform's newer IaC settings, so the build swaps in against the **previous** schema.
  The tell is a 500 whose log says `column "<x>" does not exist` — code ahead of schema, not a bad query —
  and it hides for days when the surface that broke is not the homepage (a marketing site never reads the
  tenant table and stays green). Make the migration part of the container start for the one service that
  owns the database (single migrator, fail closed: a failed migration must stop the container rather than
  serve a half-migrated database), then verify by probing **a route that reads the new column**, not `/`.
  Additive migrations (`ADD COLUMN … DEFAULT`) are safe to apply before the deploy; a drop, rename or
  backfill is the owner's decision. When the pipeline is the broken part, note that the DB host is usually
  an internal name (`*.railway.internal`) that the laptop cannot resolve — `railway run` exports it anyway,
  so the migration has to run inside the container, not from your shell.
- **A redirect_uri is usually derived from the request origin**, so production sends whatever host the
  request arrived on. Register that exact string with the provider — a mismatch stays silent until
  the provider's authorize screen rejects it, which may only happen for the reviewer, not for you.
- **Identical status codes across unrelated endpoints** mean a redirect/host artifact or an auth
  proxy short-circuiting everything; do not read them as per-endpoint failures.
- **Optional/`.optional()` env vars fail closed at the call site**, so "the page loads" never proves
  the feature works; look for the explicit 503/throw path and test that too.
- **Grepping a page or log for secrets must print nothing on success.** Strip prefix → `<redacted>` in
  the command itself (`sed -E 's/(client_id=)[^&]*/\1***/'`) so a hit can't land in a transcript.
- **Don't put a bespoke script between the user and their platform's CLI.** "Deploy through Vercel, not
  through a deploy.sh" is a real objection: a wrapper that runs `vercel link` / `env add` / `deploy --prod`
  hides which command actually did what, and the owner cannot reproduce it. Show the raw commands in the
  reply and let a script be an optional transcription of exactly those lines — same order, no cleverness.
  Keep it too if the user asks, but never make it the only path.
- **A deploy can be refused for a reason that is not in your code.** Vercel fails the deploy (not the
  build) with `deploy_failed: Vulnerable version of Next.js detected` when the pinned framework version
  is on its vulnerability list; the repo is fine, the version is not. Read the CLI's JSON error before
  touching anything else, then take the newest patch on the **same minor** (`npm view next dist-tags`
  → `backport` is the patched 15.x line), re-run the gates, redeploy. Jumping to `latest` trades a
  patch bump for a migration nobody asked for. The same refusal class covers **authorship**: once the
  project has a git remote, a deploy can come back `Blocked — the commit author doesn't have permission
  to create deployments for this project`, which is the commit's `user.email` not matching the account
  that owns the project, not a build failure. Check `git log -1 --format='%an <%ae>'` against the
  account, then `git config user.email <account email>`, `git commit --amend --reset-author` and
  force-push the private repo before redeploying.
- **New Vercel projects ship with Deployment Protection on, so every probe 302s to SSO.** Pages, API
  routes and `/api/health` alike answer `302 vercel.com/sso-api`, and a POST returns
  `401 Protected deployment` — identical symptoms for "missing route", "wrong build" and "correct but
  walled", which is exactly the misread rule zero warns about. Read the `Location`: if it names
  Vercel SSO, switch to `vercel curl <path> --deployment <alias> [curl args]`, which injects the
  bypass. Never disable the protection to make a probe work — the site usually carries someone else's
  assets or a live admin login. The exception is a project **you just created for the owner to be its
  public production site**: there protection is a misconfiguration, and the CLI cannot see or change
  it. Read it and clear it over REST with the CLI's own token
  (`~/Library/Application Support/com.vercel.cli/auth.json`):
  `GET /v9/projects/{id}?teamId={org}` shows `ssoProtection: {deploymentType:
  "all_except_custom_domains"}`, then `PATCH` the same path with `{"ssoProtection": null}`. Tell-tale
  that it is protection and not a broken build: the per-deployment URL 302s to SSO while an unrelated
  project's `*.vercel.app` alias answers 200.
- **A CLI-created project can come back with `framework: null`, and then a perfectly good build 404s
  on every path.** `vercel project create`/`add` does not always run framework detection: the build
  log shows the full Next route table and `Build Completed`, the deployment status says `● Ready`, and
  every request still returns Vercel's plain edge 404 (`x-vercel-error: NOT_FOUND`, ~79 bytes, no
  Next shell). Nothing in the build output hints at it. Check
  `GET /v9/projects/{id}` for `framework`, `PATCH` `{"framework":"nextjs"}`, redeploy — the preset
  only applies to a new build. Also note `vercel project add` is deprecated in favour of
  `vercel project create`.
- **`Deployment was blocked` with no build log is an account-level refusal, not a code one.** It looks
  nothing like a failed build (no error, no step, status `failure` within seconds) and nothing like the
  authorship block (which names permission). The usual cause is the project's team/scope no longer
  being accessible to the account deploying — `vercel login` says so in passing ("your previously
  selected team is no longer accessible; switching to your default scope"). Do not debug the repo: run
  `vercel whoami` / `vercel teams ls`, and if the owning scope is gone, recreate the project under a
  reachable account (see `references/vercel-cli-deploy.md`).
- **`vercel env add NEXT_PUBLIC_<X>` is refused when the value looks like a credential.**
  `{"reason":"public_prefix_requires_type"}` — Vercel is warning that `NEXT_PUBLIC_` ships the value to
  every visitor. When the value genuinely is public (a PostHog project key, a Maps key), say so
  explicitly with `--type config`; for a real secret, the variable is misnamed and belongs off the
  public prefix. Adding env vars also needs `--environment <target>` on current CLI versions; the
  positional form still works but prints a deprecation warning per call.
- **`.gitignore` does not govern what a CLI deploy uploads; `.vercelignore` does.** A git-ignored
  `.env.local` or local database ships unless it is excluded, so add `.env*`, `.data` and any captured
  reference dump to `.vercelignore` before the first deploy. The flip side is the reason CLI deploys
  are chosen at all: git-ignored vendor media *does* ship, which a git-based deploy would silently drop.
- **A custom domain attached to the project but still `verified: false` serves the OLD build, not an
  error.** Routing stays with the previous attachment, so a route the new code added 404s on the domain
  while it 200s on `<project>.vercel.app`, and the HTML on the domain can be a different build
  altogether (localhost `og:url`, disjoint asset chunk hashes, pages that never existed). Account-level
  `vercel domains ls` not listing the domain is a red herring — read
  `GET /v9/projects/{id}/domains` and look at `verified` per hostname. Two cheap tell-tales that it is
  routing and not code: `x-vercel-id` missing the origin region (`cdg1::…` instead of `cdg1::iad1::…`)
  and a response `age` in the hours. Fix with one `POST /v9/projects/{id}/domains/{domain}/verify` per
  hostname, then re-probe with a cache-buster; routing flips within seconds once `verified` turns true
  (`references/vercel-cli-deploy.md` §7).
- **Two hosts on one domain can serve two different builds.** A host-routed app (internal console on
  `crm.example.io`, marketing on `www`, both from one repo) means a green production deploy on the apex
  proves nothing about the subdomain. `/crm/*` may 404 on `www` **by design** (the proxy branches on
  `Host`) while the subdomain keeps serving a build from months ago — so a shipped feature reads as
  never deployed and the code looks clean. Tell-tales: the same page carries a different `<title>` or
  meta between the two hosts, and a route that exists in `src/app` 404s on the host you are probing.
  Compare the two hosts' rendered titles (and their asset chunk names) before reading anything into a
  404.
- **A subdomain can belong to another Vercel account, and the CLI reports it like a code problem.**
  `vercel alias set <deployment> crm.example.io` answers *"you don't have access to the domain … under
  <scope>"*, and `vercel domains add crm.example.io <project>` returns `domain_not_owned` (403). If
  `vercel teams ls` lists a single scope, the owner is a **different login**, not another team. Find it
  from the e-mail Vercel sent when that hostname was added (or the Domains dashboard), remove the domain
  from that project, then add it to the project here — the `crm` CNAME to `cname.vercel-dns.com` is
  already correct, and a TXT `_vercel` at the registrar is all it may still ask for. When that login is
  not reachable today, do not stall: point a subdomain you *do* own at the project and move the app's
  configurable host variable (`CRM_URL`, checked in the proxy, the auth trusted-origin list and the
  in-app links) to it — an env change and a redeploy, not a code edit.
- **The CLI's 403 does not mean the API will refuse.** `POST /v10/projects/{idOrName}/domains?teamId=…
  {"name":"<host>"}` attaches a subdomain the CLI called `domain_not_owned`, and its response body
  carries the pending verification record: a **TXT on `_vercel.<apex>`** of
  `vc-domain-verify=<host>,<token>` (one record per hostname; several TXT at that name coexist). Add
  them at the registrar, then `POST /v9/projects/{id}/domains/{host}/verify` per hostname and read
  `GET /v9/projects/{id}/domains?teamId=…` for `verified` before expecting routing to move. A 409
  `domain_already_in_use` with a `domain.verification[]` array is the same information for a host that
  an earlier attempt already attached — do not read it as a dead end. The CLI token is in
  `~/Library/Application Support/com.vercel.cli/auth.json`.
- **Never judge rendered state from a backgrounded browser tab.** Chrome pauses
  `requestAnimationFrame` when the tab is hidden, so anything animated in on mount (framer-motion,
  GSAP, CSS transitions driven from JS) freezes at a partial frame: an entrance fade sits at
  `opacity: 0.4` or `0` forever and the page looks catastrophically broken when it is fine. Screenshots
  and computed-style reads from a headless/offscreen tab hit this constantly. Before trusting any
  visual or opacity measurement: `cdp('Page.bringToFront')`, then assert
  `document.visibilityState === 'visible'` **and** re-read the value after the animation window — and
  when the same page renders correctly at another viewport or on the live host, suspect the harness
  before filing a bug. Confirm on the unmodified production build before blaming the change.
- **A localhost 200 does not prove your server is the one answering.** Ports from earlier sessions stay
  bound, and `next start` on a busy port fails with `EADDRINUSE` while the old project keeps serving —
  so probes, screenshots and text searches silently measure the wrong app. Confirm the identity (page
  title, a marker string, or `lsof -nP -iTCP:<port> -sTCP:LISTEN` for the PID) before concluding
  anything, and start on a port you verified is free.
- **Probe the stable alias, not the per-deployment URL** (`vercel inspect <url>` → `Aliases`), and
  never reuse the credentials in another deployment's env to "check" a value; confirm the key
  *names* that are set and let the deploy's own error surfaces report the rest.
- **A credential pasted into chat has already leaked.** Ask for the value as a file instead
  (`printf '%s' '<value>' > ~/.hermes/secrets/<name>` then `chmod 600`, and read it from there with
  `$(cat …)` so it never enters an argument or the transcript). When the user pastes it anyway, save it
  to that file, confirm only that the *name* is set, and state the rotation step as its own line — the
  chat log outlives the demo. Flag a weak admin password at the same moment rather than quietly
  shipping it onto a live admin URL.
- **`vercel login` is an OAuth device flow, not an email sign-in.** It prints
  `https://vercel.com/oauth/device?user_code=XXXX-XXXX`; the account is whatever the person signs in
  with *on that page*, and a positional email argument is deprecated and ignored — it sends nothing to
  that inbox, which reads to the user as "it went to the wrong address". Ask for a device-code approval
  (or a token in a `600` file), poll the CLI process for its own success, and expect the code to expire
  in ~10 minutes if nobody approves.
- **Canonical and Open Graph URLs are deploy artefacts.** A `metadataBase` built from a hardcoded
  `localhost` (or from the per-deployment URL) makes every `<link rel="canonical">` and `og:url` wrong
  in production while the page renders perfectly. Derive the origin from the host's stable production
  hostname (`VERCEL_PROJECT_PRODUCTION_URL` on Vercel) with an explicit env override, and verify on the
  live host that canonical, `og:url`, `robots.txt`'s `Host`/`Sitemap` and the sitemap's URL count all
  name the production alias — a sitemap generated from the database silently loses rows when the
  deployed build cannot reach it.

Project-specific probe sets (hosts, endpoints, where existing credentials live) belong in a
`references/<project>-<host>.md` file next to this skill, not in the rules above.
