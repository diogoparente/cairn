# Deploying a Next.js app with the Vercel CLI

Order that works, and the things that cost time on a first deploy.

## Sequence

```bash
vercel login                        # OAuth device flow: approve in a browser session already
                                    # signed in to vercel.com; a positional email is deprecated/ignored
vercel link --yes --project <name>  # also writes VERCEL_OIDC_TOKEN into .env.local
vercel env add DATABASE_URL --environment production < ~/.hermes/secrets/<db-url>
printf '%s' '<value>' | vercel env add ADMIN_EMAIL --environment production
DATABASE_URL=… npm run db:migrate && DATABASE_URL=… npm run db:seed   # BEFORE the first request
vercel deploy --prod --yes
vercel ls <project>                 # status + which deployment is Production
vercel inspect <deployment-url>     # → Aliases section holds the stable production host
```

Env vars apply only to a **new** deployment: adding one does not change the running build.

## 1. `vercel deploy` uploads the working tree, not the git index

`.gitignore` does not protect a deploy; `.vercelignore` does. Files that are git-ignored **ship anyway**
— which is how git-ignored vendor media reaches the site, and equally how a local `.env` would.

```
node_modules
.next
.data
.git
docs/reference
*.log
.env*
```

Add `.env*` before the first deploy to any repo that keeps secrets in `.env.local`.

## 2. Vercel refuses to deploy a framework version it calls vulnerable

The CLI fails the deploy, not the build:

```json
{"status":"error","reason":"deploy_failed",
 "message":"Vulnerable version of Next.js detected, please update immediately."}
```

It is a version gate, not a code error — nothing in the repo is broken. Fix by taking the newest
patch on the **same minor** rather than a major jump:

```bash
npm view next dist-tags          # `backport` is the patched 15.x line, `latest` may be a new major
npm i next@15.5.28               # stay on the minor the app was built against
npm run typecheck && npm run build && npm run smoke
```

Re-run the gates before redeploying: a patch bump inside a minor is low risk but not no risk, and the
deploy is the last place to discover it.

## 3. Deployment Protection is on by default on new projects

With Vercel Authentication enabled, **every** path — pages, API routes, `/api/health` — answers `302`
to `vercel.com/sso-api`, and a POST comes back `401 {"error":{"message":"Protected deployment"}}`.
Plain `curl` therefore cannot verify a deployment, and the wall is indistinguishable from a broken
auth proxy unless you read the `Location`.

Use the CLI's bypass instead — it forwards extra flags to curl:

```bash
vercel curl /api/health --deployment <project>.vercel.app
vercel curl /api/checkout --deployment <project>.vercel.app -s -X POST \
  -H 'content-type: application/json' -H 'origin: https://<project>.vercel.app' -d @body.json
```

Give the client access without weakening this: invite them to the project as **Viewer**, or switch
*Deployment Protection* to **Password Protection** where the plan allows. Never turn it off on a site
carrying someone else's photography or a working admin login.

**When the project is a brand-new one you created for the owner as its public production site**, the
wall is a misconfiguration, not a safeguard — a public marketing/SaaS host must answer plain `curl`.
The CLI exposes no command for it; read and clear it with the CLI's own token:

```bash
# token lives in ~/Library/Application Support/com.vercel.cli/auth.json (.vercel/project.json has ids)
GET  /v9/projects/{projectId}?teamId={orgId}      # ssoProtection.deploymentType = all_except_custom_domains
PATCH/v9/projects/{projectId}?teamId={orgId}  {"ssoProtection": null}
```

## 4. Verify against the stable alias, not the deployment URL

Each deploy gets a new `…-<hash>-<team>.vercel.app`; the stable hosts are listed under `Aliases` in
`vercel inspect` (`<project>.vercel.app`, `<project>-<team>.vercel.app`). Probe the alias, or the
checks pass today and point at a frozen build tomorrow.

`<project>.vercel.app` is global, not scoped to your account: if a stranger already owns that name the
project gets `<project>-<team>.vercel.app` instead. Read the hostname off `vercel alias ls` and grep
the served `<title>` before treating a domain as yours — a 200 on the guessed domain can be somebody
else's unrelated app.

Minimum proof after a deploy: a health route that names the live datastore driver
(`{"status":"ok","driver":"pg"}`), one real write through the public API, and that write read back
from the database — pages returning 200 proves neither connectivity nor persistence.

## 5. A deploy can be blocked on commit authorship once a git remote exists

```
status ● Blocked
reason The deployment was blocked because the commit author doesn't have permission
       to create deployments for this project.
```

Once the repo is connected to a remote (or pushed to one), Vercel reads the commit author and compares
it with the account that owns the project. A build that worked as a plain upload suddenly stops
deploying with no code change — the local `user.email` is something like a domain address while the
Vercel account is a personal one.

```bash
git log -1 --format='%an <%ae>'            # what Vercel sees
vercel whoami                              # which account owns the project
git config user.email '<account email>'    # repo-local, not --global
git commit --amend --reset-author --no-edit
git push --force-with-lease origin <branch>
vercel deploy --prod --yes
```

Set the identity **before** the first push to a new repo so the history never needs rewriting. A
`● Blocked` entry in `vercel ls` never built — do not try to promote it; deploy again after the amend.

A `failure :: Deployment was blocked` with **no build log and no error step** is a different refusal:
the owning account/scope is gone or unreachable (`vercel login` reports "your previously selected team
is no longer accessible"). Check `vercel whoami` / `vercel teams ls`; if the scope is dead, rebuild the
project on a live account (§6) — the repo and the domain are unaffected.

## 6. Rebuilding a lost project from scratch

When the account holding the project disappears, the git repo, the domain and the databases all
survive — only the project wiring is gone. Rebuild it in this order; each step is cheap to redo and
expensive to reorder.

```bash
vercel login                                   # device flow; approve as the NEW account
vercel project create <name>                   # `project add` is deprecated
vercel link --yes --project <name>             # writes .vercel/project.json (+ .env.local)
# env: one call per name, values from files — never from the transcript
#   public keys need --type config (see below); secrets are fine as-is
vercel git connect                             # connect owner/repo so pushes to main deploy
vercel deploy --prod --yes
vercel alias ls                                # which stable host actually points where
```

Set, then fix, in this order — each of these produces a *green* build that still serves nothing:

1. **`framework` is often `null` on a CLI-created project.** The build log prints the full Next route
table, the deployment is `● Ready`, and every path returns Vercel's 79-byte edge 404
(`x-vercel-error: NOT_FOUND`) because the Next output was never mounted. `PATCH /v9/projects/{id}`
`{"framework":"nextjs"}`, then redeploy — the preset only affects a new build.
2. **Deployment Protection** (§3): clear `ssoProtection` for a public production host.
3. **Env classification, not env copying.** A repo `.env` is the dev file: `localhost` origins,
test-mode keys. Every value is re-derived for the target — public origin from the host's own domain,
`_PROD` twins under their un-suffixed names, dev database replaced by the production one. Validate
credential-shaped values against the live API before deploying them (a test-mode price id 404s
against a live key; a wrong database points the site at dev data and looks perfectly healthy because
pages render).
4. **`NEXT_PUBLIC_*` with a credential-shaped value is refused** —
`{"reason":"public_prefix_requires_type"}`. Genuinely public values (analytics project key, maps key)
need `--type config`; a real secret under that prefix is misnamed.

`vercel link`/`deploy` write `.env.local` and a `VERCEL_OIDC_TOKEN` into the repo; both belong in
`.gitignore` (`.env*` already covers it) and neither is a deploy input.

## 7. Claiming a domain and cutting DNS over

Claim the domain **before** touching DNS, because the claim is what tells you which records are
missing.

```bash
POST /v10/projects/{projectId}/domains?teamId={orgId}   {"name":"example.com"}
→ {"verified": false, "verification":[{"type":"TXT","domain":"_vercel.example.com",
   "value":"vc-domain-verify=example.com,<hash>"}]}
```

One TXT per hostname, all at `_vercel`. Without them Vercel refuses to serve the domain even when the
CNAME is correct, and the failure looks like a generic host misconfiguration.

Records a Vercel-hosted apex + `www` + a subdomain need:

| name | type | value |
|---|---|---|
| `@` | A | the anycast IP Vercel currently shows (`216.198.79.1` today; take it from the dashboard) |
| `www` | CNAME | `cname.vercel-dns.com` |
| `<sub>` | CNAME | `cname.vercel-dns.com` |
| `_vercel` | TXT | the `vc-domain-verify` value(s), one per hostname |

**A per-project CNAME (`<hash>.vercel-dns-017.com`) belongs to whichever project currently owns the
domain** — that is the record to look for when a domain still resolves to the old deployment. Replace
it with the generic `cname.vercel-dns.com`, which works for any project.

Order the cutover so the app is never self-inconsistent:

1. Flip the app's canonical-origin env (auth URL, `metadataBase`, callback base) to the **final**
domain and redeploy. Doing this after the DNS change leaves a window where logins redirect to the
host that no longer serves the app.
2. Claim the domains, apply the TXT records and the CNAME.
3. **Re-run the ownership check explicitly, then read `verified` again.** The claim can stay
`verified: false` even once the TXT records are live; nothing re-checks it on its own.\
`POST /v9/projects/{id}/domains/{domain}/verify?teamId={org}` (once per hostname — apex and `www` are
separate), then `GET /v9/projects/{id}/domains` and read `verified` for each.
4. Confirm the live host serves the new build: title, a marker string unique to the new code, one
DB-backed page, and an auth-gated route redirecting to `/login?callbackUrl=…` **on that same host**.
5. Make one host canonical. Serving the app on both apex and `www` splits auth cookies (host-scoped by
default) and every canonical/`og:url`. `PATCH /v9/projects/{id}/domains/{apex}?teamId={org}`
`{"redirect":"www.example.com","redirectStatusCode":308}` — the apex then 308s to the canonical host.

**A negative DNS answer is not evidence the record is missing.** Resolvers cache the *absence* of a
name for minutes, so `dig +short _vercel.example.com TXT` returning nothing right after the owner
saves the record looks exactly like "they didn't add it" and sends you back to them for nothing.
Ask the zone's authoritative servers directly and only then draw a conclusion:

```bash
dig +short <zone> NS                          # the registrar's nameservers
dig +short @<ns1> _vercel.example.com TXT     # ground truth, cache-free
dig +short @<ns1> www.example.com CNAME
```

**A stale per-project CNAME does not block the cutover.** Vercel routes by Host header at the edge, so
once the domain is claimed and verified the new project serves it even while the record still names
the old project's `<hash>.vercel-dns-017.com` target. Swap it to `cname.vercel-dns.com` as cleanup, not
as a blocker — and say so, because "the CNAME is unchanged" otherwise reads as "the cutover failed".

A registrar behind a bot wall (Cloudflare "Verify you are human" on the DNS page) is not something to
automate around: hand the record table to the owner, or ask for an API key written to a `600` file.
`dig +short <name> TXT` before and after is the cheap way to see whether the records exist yet.

### Attached but unverified: the domain keeps serving the previous project's build

A domain can sit in the project's domain list with `verified: false` and still resolve — just not to
your project. Vercel leaves the hostname on whatever attachment answered before, so the symptom is not
"the domain is broken" but "the domain serves stale content": a newly added route 404s there while the
same path is 200 on `<project>.vercel.app`, metadata still names the old origin, and the asset chunk
hashes are disjoint from the current build.

Diagnose in this order — the first two settle it without touching anything:

```bash
curl -sS https://<domain>/<new-route> -o /tmp/a.html -w '%{http_code}\n'
curl -sS https://<project>.vercel.app/<new-route> -o /tmp/b.html -w '%{http_code}\n'
curl -sSI https://<domain>/ | grep -iE 'x-vercel-id|x-vercel-cache|^age'
```

- `x-vercel-id` with one segment (`cdg1::…`) means the edge answered without an origin build;
  `cdg1::iad1::…` (edge + region) is a deployment actually serving it.
- Compare `_next/static/immutable/chunks/*` filenames from both bodies; a mostly-disjoint set is two
  different builds, which no amount of cache-busting will reconcile.
- `GET /v9/projects/{id}/domains?teamId={org}` shows `verified`, and `createdAt` tells you whether the
  domain was added just now (a fresh `createdAt` plus `verified: false` is the whole story).
- `vercel domains ls` lists **account** domains; a project-level attachment missing from it is normal
  and does not mean the domain belongs elsewhere.

Then verify each hostname explicitly — apex and `www` are separate records:

```bash
POST /v9/projects/{id}/domains/{domain}/verify?teamId={org}   # once per hostname
GET  /v9/projects/{id}/domains?teamId={org}                    # verified: true on both
```

Routing flips within seconds of `verified: true`; the response's `age` drops to single digits. Confirm
with the new route **and** with the metadata that should name the final host (`og:url`, `<link
rel=canonical>`, sitemap URLs) — an old build is usually also the build that had `localhost` baked in.
