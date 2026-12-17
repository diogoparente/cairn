---
name: multi-tenant-subdomain-saas
description: "Use when a SaaS needs per-tenant subdomains + RLS."
version: 1.0.0
author: Hermes Agent
license: MIT
metadata:
  hermes:
    tags: [multi-tenancy, subdomains, rls, postgres, better-auth, saas-architecture]
    related_skills: [mvp-fullstack, omp, solo-saas-portfolio]
---

# Multi-tenant SaaS on subdomains

## When to use

- A product must give each customer — or each of their locations — its own `<slug>.<root>`.
- Auditing whether existing tenant isolation is real, or consolidating ad-hoc `where tenantId = ?`.
- NOT for a single-tenant internal tool, and NOT for roles inside one tenant (that is RBAC, §4).

Reference implementation in Diogo's portfolio: `~/projects/teamdock` — `packages/shared/src/host.ts`,
`packages/db/src/tenant-session.ts`, `packages/db/src/runtime-role.ts`, `packages/auth/src/index.ts`.
Read those before inventing a variant.

## 1. Decide the ladder first — it changes every table

| Ladder | Subdomain | Consequence |
| --- | --- | --- |
| Account → Location | `<location>.<root>` | needs an account layer above the tenant; one bill, one login across locations; matches a per-location price |
| Account == Location | `<business>.<root>` | fewest tables; multi-location owners get separate logins and bills |
| Account owns subdomain, locations as paths | `/l/<city>` | cheapest schema, worst storefront URL, every public route becomes location-aware by query param |

Ask which one before writing any spec: the answer rewrites the tenancy section, not a table row. Tie it to
how the product is **priced** — if the price unit is the location, the location is the subdomain, and the
account is the thing that pays.

## 2. Host resolution is a pure function with its own tests

`parseHost(rawHost, rootDomain) -> { kind: 'marketing' | 'app' | 'api' | 'tenant' | 'reserved' | 'unknown', slug? }`

- Strip the port and a trailing dot; lowercase; accept **one** label only (`a.b.<root>` is `unknown`).
- Reserved labels list (`app`, `www`, `api`, `admin`, `auth`, `billing`, `docs`, `mail`, `signup`, `login`,
  `static`, `status`, `support`, …) plus product-specific ones (`book`, `dashboard`, `legal`).
- Slug rule: `^[a-z0-9](?:[a-z0-9-]{1,38})[a-z0-9]$`, enforced at **both** creation and parse time.
- Companions: `buildTenantUrl`, `buildAppUrl`, `safeNextPath` (same-root only, blocks open redirects).
- Root domain comes from env; use `lvh.me` locally so `acme.lvh.me:3000` resolves with no `/etc/hosts`.

## 3. Where the dashboard lives decides the security boundary

Two shapes, and they are not equivalent:

| Dashboard on | Isolation story | Cost |
| --- | --- | --- |
| `app.<root>` | host ≠ tenant; every tenant-host route is public by construction; session cookie stays host-only | merchant works outside their branded origin; per-location links get a `/b/<slug>` prefix |
| `<slug>.<root>` | host identifies the tenant but **no longer separates public from private** | the **route** selects the scope; a mis-declared route is a leak |

When the dashboard sits on the tenant host, write this into the spec verbatim: every route declares the
scope it may run under, the tenancy plugin refuses a public scope on a dashboard route, and an
unauthenticated dashboard route redirects to the app-host login instead of degrading to the public scope.
That single sentence is the whole difference between a safe design and a storefront that can read orders.

## 4. Sessions, roles and customer identity

- `crossSubDomainCookies: { enabled: true, domain: ROOT_DOMAIN }` with a product `cookiePrefix` and
  `trustedOrigins` covering the app origin plus the wildcard subdomain; `useSecureCookies` from protocol.
- Sign-in renders on `app.<root>` only; a cold hit on a tenant dashboard redirects to
  `app.<root>/login?next=<absolute tenant url>` and `safeNextPath` validates the return.
- Two identity systems, never one: **membership** authorises the dashboard, **customer** auth (magic
  link) authorises the storefront. A customer session must not satisfy a dashboard route even when the
  cookie is valid on that host — check membership, not the cookie.
- Roles are RBAC inside the tenant (owner / manager / staff); effective permission = role grants ∩
  enabled modules. Never derive access from a plan name or a client-side flag.

## 5. Isolation: Postgres RLS with transaction-local settings

`references/rls-and-runtime-role.md` has the concrete recipe (policies, scopes, grants, test shape).
The rules that matter:

- Every tenant table carries `organization_id` NOT NULL, indexed, and a policy comparing it to
  `current_setting('<app>.organization_id', true)`.
- `set_config(..., true)` — transaction-local only. Session-local settings on a pooled connection carry
  one request's tenant into the next.
- Verify the setting inside the transaction **before** the callback runs; throw a typed error when it is
  absent rather than returning an empty result set.
- Three scopes cover the **merchant** side: tenant (authenticated), workspace lookup (pre-auth host →
  tenant row, read-only on the tenant + public catalogue), storefront (the narrow anonymous write
  surface).
- A **fourth scope** exists as soon as the product has a business-agnostic client app (one app, the
  client's businesses listed inside): `withCustomer(customerUserId)` — read-only, selecting the public
  catalogue of only those businesses where that identity has a `customers` row, plus its own bookings,
  orders and receipts. It books by calling the same public path, never a privileged one. Policies check
  **ownership** (`customer_user_id`), not merely `business_id` — see the pitfall below.
- The app connects as a least-privilege role (`NOSUPERUSER NOBYPASSRLS`), never the owner; `FORCE ROW
  LEVEL SECURITY` so even the owner is policy-subject; migrations run as owner, the app never does.

## Pitfalls

- **A client app inverts the isolation axis, and a business-scoped policy leaks it silently.** Every
  merchant surface scopes by organization; a consumer app scopes by **person**, across businesses that
  must never learn about each other. A policy filtering only by `business_id` lets any signed-in client
  read every other client of the same shop; one filtering only by the person's own rows shows business
  A's data inside business B's card. Test both crossings — same business/other customer, and other
  business/same customer — plus the anonymous attempt, and give the app its own per-business notification
  preferences so muting one merchant does not mute the rest.
- **Module-level tenant state is a cross-request leak.** A global `setTenantContext(...)` mutated in a
  request hook shares one tenant across concurrent requests. Tenant scope is a function argument or a
  transaction-local setting — never module state. Grep for the setter before believing existing
  isolation is real.
- **Verify isolation as the runtime role, never the owner.** `set local role app_role;` inside a transaction, then set the tenant setting and count: a superuser bypasses RLS even with `FORCE ROW LEVEL SECURITY`, so the same query taken as the owner returns every row and proves nothing. The test that matters is `own=1, other=0, cross-tenant INSERT rejected`.
- **`psql -c` prints its command tag**, so `A=$(psql -tAc "insert … returning id")` captures `uuid\nINSERT 0 1`. Setting the tenant setting to that multi-line value matches no row and reads exactly like a broken policy — pipe through `head -1` (or use `-q`) before building any id from psql output.
- **Foreign ids answer `404`, never `403`.** `403` confirms the row exists.
- **The storefront write scope is the only anonymous door into the DB.** Enumerate the exact tables and
  columns it may touch (own business only: bookings, order rows, own customers/magic-link tokens) and
  test the exclusions — memberships, subscriptions, any other tenant's rows.
- **Do not couple orders to a payment gateway on day one.** SMB merchants commonly take cash or bank
  transfer and have the merchant record it; a gateway is additive later if `payments.provider` is an
  enum. Modelling checkout as gateway-only bakes out the customers he actually sells to.
- **The runtime role must exist before the first boot.** Create it once with the owning credentials
  (`bun run db:rls` or the repo’s equivalent) before the app ever starts, and keep migrations in a
  pre-deploy step rather than at boot — a rolling deploy starts two containers and both would migrate.
  A deploy that skips the role does not fail: it succeeds, then fails every request against a
  connection role that does not exist.
- **Check whether the wildcard already exists, and what it points at, before calling DNS a blocker.**
  `dig +short A anythingrandom.<root>` answers when a `*` record was set years ago for parking:
  registrars park wildcards on a host like `pixie.porkbun.com`, which serves a plain-HTTP 200 and then
  fails the TLS handshake on that hostname. A `curl -L http://…` probe therefore reads as "DNS is fine"
  while the app can never answer on the host, and the inverse — telling the user wildcard DNS is missing
  when the record exists — costs a needless detour into their registrar. Resolve the record, read the
  target, test the HTTPS path, and only then report the state.
- **Wildcard DNS and TLS are prerequisites**, and local `lvh.me` hides the dependency until deploy.
  A platform-provided hostname (`*.vercel.app`, `*.up.railway.app`) cannot serve `<slug>.` subdomains
  at all, so a custom apex you control is mandatory: "just deploy it" is blocked on DNS, not on code,
  and saying that before building anything beats a half-deployed app.
- **Custom domains are their own feature** (verification + certificates). Reserve the nullable column,
  do not add a parser branch before the flow exists.
- **The account layer earns its keep only with multi-location customers.** With one location, it is a
  table and a join for nothing — but retrofitting it later touches every tenant table, so if the price
  unit is the location, build it now.
