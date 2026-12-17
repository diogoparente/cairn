---
name: production-readiness-audit
description: "Use when auditing a deployed product end to end."
version: 1.0.0
author: Hermes Agent
license: MIT
metadata:
  hermes:
    tags: [audit, security, operations, deployed, report]
    related_skills: [production-deploy-verification, dogfood, landing-page-copy]
---

# Auditing a deployed product

## When to use

- The owner asks for "a full check", "a security report", "what is still missing", before a launch, before
  selling, or after a burst of features landed.
- NOT the same job as `dogfood` (exploratory UI bugs) or `production-deploy-verification` (did *this* commit
  reach prod). This audits the posture of the whole deployment and ends in a written report.

## Rule zero: the deployment is the truth

The repository describes what was intended. The deployed environment, its variables and the responses the
hosts actually return describe what a customer gets. Every finding needs a probe behind it — an HTTP status,
a variable's value, a grep count — and the report's evidence column carries that probe. A finding without a
probe is an opinion, and the owner will ask how you know.

## Procedure

1. **Fix the scope line.** Commit sha of the branch that deployed, every host (marketing, app, tenant
   subdomain), and the platform services. Everything below is dated against that sha.
2. **Repo hygiene.** Secrets in tracked files
   (`git grep -nIE "(sk-[A-Za-z0-9]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{12,}|BEGIN [A-Z ]*PRIVATE KEY)"`),
   `.env` tracked or not, `TODO|FIXME|XXX` count, CI workflow present and what it runs, `strict` +
   `noUncheckedIndexedAccess` in the base tsconfig, and the real test counts per package.
3. **Dependencies.** `<pm> audit` and `<pm> outdated`. **Separate dev-only tooling from runtime before
   writing a number at the top** — three moderate advisories inside a scaffold app's CLI are not "three
   vulnerabilities in the product", and saying so first destroys the report's credibility.
4. **The deployed configuration.** Read the platform's variables (`railway variables --json`, `vercel env ls`,
   `fly secrets list`) and compare them with what the code requires at boot. The recurring killers:
   - a development transport left in production (mail provider `console`) — every notification feature is
     inert, including ones shipped that same week;
   - an optional flag whose absence silently disables a safety net (`REQUIRE_EMAIL_VERIFICATION`, `*_ENABLED`);
   - a secret that exists only because a probe returned `401` rather than `503`.
5. **HTTP posture, by curl.** `curl -s -D - -o /dev/null` on each host and read HSTS, `Content-Security-Policy`
   (or `frame-ancestors`), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`. Then probe the
   edges: the cron endpoint without its secret (expect 401, 503 means unconfigured), a webhook with an
   unknown provider (expect 4xx, never 500), an unknown tenant slug (404), the legal pages
   (`/privacy`, `/terms`, `/cookies`), `robots.txt`, and the sitemap's URL count against the route list.
6. **Authn / authz facts, read from code.** Password minimum, verification flag and its gating condition,
   rate limits on sign-in and on every public write, permission gate plus tenant-from-host on exports, and
   `timingSafeEqual` on shared secrets. For RLS, check *every* tenant table including the newest, but never
   report the raw `enableRLS()`-vs-`pgTable(` gap as a finding: list the tables without it and classify them
   first — auth/session, verification, webhook and rate-limit counter tables are not tenants, so a 33-of-39
   count would read as six leaks that do not exist.
7. **Operational gaps.** A background job is only real if something schedules it: a cron route with no
   platform cron service is dead code — check the service list, not the route. Then backups and restore
   (documented? plan known?), monitoring and alerting (uptime check, error tracking), and any deprecation
   deadline the platform prints in its own logs at boot.
8. **Client weight and SEO.** HTML bytes, JS+CSS bytes across the assets the page references, images per
   page, `alt` coverage, one `h1` per page, `lang` (and its value per locale), meta description, structured
   data.
9. **Completeness.** Count closed vs open roadmap items, then name the gaps that block the commercial
   claim (for a Portuguese product: certified invoicing; for any product: expiring pending states, a plans
   screen the panel links to, a scaffold app in the monorepo).
10. **Write the report** with `templates/audit-report.md`: executive summary of five findings, a severity
    table with an evidence column, what passed (the owner needs to know the good parts are checked too),
    operations, quality, completion, and a plan ordered by urgency with effort estimates.

## Phase two: closing what one commit can close

When the report lands, the owner's next sentence is usually "fix what you can, the rest when I am back".
The table then splits into four piles, and only the first one ships now:

1. **Fixable in a commit** — security headers, a boot warning for a silently inert config, a scheduler for a
   job nobody calls, a repo slug pointing at a repository that does not exist, the runbook in `docs/`.
2. **Needs an account or a key** (mail provider, error tracking, uptime) — leave the code ready and write
   the steps in order in `docs/operations.md`, including the flag that must be switched on **last** because
   it depends on the transport working.
3. **Needs the owner's decision** — legal identity and contact, the backup plan, finishing or deleting a
   scaffold app in the monorepo.
4. **Needs a legal entity** (a privacy page names a controller) — do not invent one.

- **Verify every fix with the probe that found it, after the deploy.** The same `curl -D -` for headers, a
  dispatched run of the new workflow, the endpoint's own JSON body. A deploy marked `SUCCESS` is not a
  verified fix, and a workflow that ran green without its body being read is a claim, not evidence.
- **Re-prove the pipeline after you touch its configuration.** A platform can accept a deploy-config change,
  keep a manual redeploy building, and mark every push skipped — the hosts stay healthy on an old sha while
  nothing ships, which is the hardest failure to notice because nothing is red. Push a change to a real file
  and read the deployment list for the new sha before calling the migration done.
- **A job with no scheduler is closed by scheduling it, not by documenting it.** When the platform has no
  cron service, a scheduled GitHub Action calling the endpoint with the shared secret is the zero-cost
  scheduler: store the secret as a repository secret by piping the platform's value in, never echoing it,
  and make any non-200 exit non-zero so silence becomes a red run.
- **Make the silence audible.** Where the underlying config cannot be fixed yet (a development mail transport
  in production), a boot warning in the entrypoint is a real fix — the next operator reads the log instead
  of debugging a feature that was never broken.
- **Never close a compliance finding with placeholder text.** A privacy page carrying a bracketed company
  name looks answered and is worse than the 404 it replaced; leave it open with the exact inputs required.
- **Append a dated note to the report and re-deliver it.** The owner reads the document, not the chat: a
  report still listing fixed items as open is a new inaccuracy, and the note is also where the blocked items
  and what blocks them (account, decision, entity) are stated plainly.

## Not deployed yet: the launch-readiness verdict

When the product is a working clone or prototype and the owner asks "could I put this in front of buyers or
take money today?", the audit is not of a deployment but of the distance to one. Answer with blockers, in
this order, and never with the feature count:

1. **Legal/IP and entity** — the brand, the plan document and the copy belong to someone else; a written
   licence is the largest risk, and an entity is what unblocks business verification.
2. **Money** — no gateway and no certified invoicing means the first real payment creates a tax problem, not
   a reconciliation one.
3. **Account lifecycle** — without transactional email there is no verification, no password recovery and no
   receipt: one forgotten password loses the account.
4. **Operations** — scheduled jobs on a laptop, no backups, no logs/alerting/health check, no rate limiting,
   shared demo credentials on an admin account.
5. **Data separation** — demo users in the only database; production needs a clean one.
6. **Money edges and privacy** — late-priced backfills, cycle-boundary volume, PII exposed through the
downline.

- **Keep the verdict in the repo, not only in the chat.** Write `docs/readiness.json` (id, area, item, status
  `em falta`/`parcial`/`feito`, phase, what it blocks, evidence) and render it into the living document;
  tick an item in the same merge that closes it. Prose readiness drifts the moment the next feature lands.
- **Phase the exit, don't hand over a list.** Phase 0 = licence, clean DB, deploy/rollback, backups, alerts,
  rate limiting, admin 2FA (days). Phase 1 = gateway + invoicing, email, RGPD, corrected money edges (weeks).
  Phase 2 = a closed pilot with real members and assisted reconciliation, before any public registration.
- **Say which version is ready.** A demo with disclosed manual payments and no registrations accepted is
  ready today; the operating product is a phased build. The sentence the owner needs is that distinction,
  not a softened "almost there".

## Pitfalls

- **A webhook that answers 200 has not proven it granted anything.** Read the row it should have written
  and the badge the customer sees; a handler that ignores an event type it never coded returns the same
  `200` as one that synced. The full probe — signed event with the endpoint's own signing secret, real
  provider object, cleanup order — is in `references/billing-entitlement-proof.md`.
- **Validate the vendor the owner names against the money flow before an adapter is written.** "Use X for
  payments" is a direction, not a design: a merchant-of-record provider (Paddle) can charge the owner's own
  customers but has no connected accounts, so it cannot collect *the merchant's* customers' money — that
  question is a decision point for the owner, and the mismatch surfaces after the adapter is built if nobody
  asks first. Same for SMS: a gateway keyed to the owner's account is a cost the owner carries, while the
  product's zero-marginal-cost promise assumes the merchant's own credentials.
- **A route that exists is not a feature that runs.** The reminders endpoint, the webhook, the cron sweep:
  each can be correct and unused. Check the scheduler and the platform's service list before calling it done.
- **Audit the newest feature against the deployed configuration.** The failure that matters most is a feature
  that passed its tests and cannot work in production — a cancellation code that needs email while the mail
  transport is `console`. Put that finding first, above the theoretical security ones.
- **Reading a platform's variables is not reading secrets.** Print names and non-secret values (`console`,
  `true`/`false`, presence of a key) and never echo a secret into the report; "`RESEND_API_KEY`: absent" is
  the finding, not the value.
- **Config-as-code deprecations carry dates.** A boot warning that the old config file stops working is an
  operational deadline, not noise — quote the date and put it in the plan.
- **Legal pages are a finding, not a nice-to-have.** A product collecting names, emails and phones without
  privacy, terms and cookie pages is a compliance gap in the EU; probe the routes instead of assuming.
- **Do not let the report become a narrative of your session.** The owner reads the table and the plan; the
  prose explains only what the probes cannot show.
- **Say what passed.** RLS coverage, test counts, signature checks, timing-safe comparisons and "no secret
  in git" belong in the report — otherwise it reads as a list of accusations and gets discounted.

## References

- `references/billing-entitlement-proof.md` — the three links of a payment integration, the signed-event
  probe, price divergence as a launch blocker, and the cleanup order after a test-mode purchase.
