---
name: principle-security
description: "Apply when a change touches auth, money, user data or tenancy: can it be broken?"
disable-model-invocation: true
version: 2.1.0
author: Diogo Parente
license: MIT
metadata:
  hermes:
    tags: [dph, security, owasp, saas, auth, rls, secrets, review]
    related_skills: [dph-mode, principle-verification, requesting-code-review, production-readiness-audit]
---

# Security — the gate

A dph principle. Apply it on any change that touches auth, sessions, money, user data, uploads, tenancy or
dependencies — and before a launch.

## The 12 checks

1. **AuthZ on every query.** Every server action / route handler verifies the session and that the row
   belongs to the user or tenant (RLS or an explicit `where user_id = …`). Never trust a client-supplied id.
2. **Secrets.** Env only — not in git, not in `NEXT_PUBLIC_*`, not in logs. `.env*` gitignored. On a leak:
   rotate, then record it.
3. **Input validation at every boundary.** zod (or equivalent) on every body and query param — types are not
   runtime checks.
4. **SQL.** Parameterised (Drizzle) only; check any raw `` sql` `` for user input.
5. **XSS.** No `dangerouslySetInnerHTML` on user input; sanitise rich text. React escapes by default.
6. **Sessions / CSRF.** httpOnly · secure · sameSite cookies; session checked server-side on every request —
   middleware alone is not enough.
7. **Open redirects.** Never `redirect(searchParams.get('next'))` unvalidated — allow a known prefix only.
8. **Rate limits and webhook signatures.** Login / OTP / reset / checkout / contact endpoints are limited;
   every webhook verifies its signature.
9. **Payments.** Amounts computed server-side from the DB plan, never from the client; idempotency on
   webhook handlers; test keys never in production.
10. **PII in logs and errors.** No emails, tokens or full objects in console; error responses leak no stack
    trace or SQL.
11. **Dependencies.** `bun audit` / `npm audit` clean on high/critical; no package for a one-liner.
12. **Multi-tenancy.** RLS enabled and tested; every admin route role-gated and tested with a non-admin
    session.

## How to run the review

- `requesting-code-review` runs the security scan section — start there.
- Then grep the diff for the risky patterns: `env`, `NEXT_PUBLIC_`, `dangerouslySetInnerHTML`, `` sql` ``,
  `raw(`, `redirect`, `fetch(`.
- Confirm each of the 12 or mark it "not applicable" — never skip silently.
- **Whole-repo or branch-diff review:** the `hermes-security` plugin runs a full scan (threat model →
  chunked parallel reviewers → independent validators → sealed report). Drive it as the parent through the
  `security_scan_*` tools and `delegate_task` — recipe in `references/hermes-security-scan.md`.

## Pitfalls that keep coming back

- **Request headers are attacker input.** `Host`, `x-forwarded-host`, `x-url` and `cf-connecting-ip` are set
  by the client unless a proxy in front overwrites them. Never build absolute links (confirmation/claim/
  reset URLs) from them, and never key a rate limit on them — read the base URL from config.
- **Email match is not proof of identity.** A public action that treats "this email already has a customer
  row" as ownership, or a first sign-in that activates an allow-listed admin address without mailbox
  verification, is an account-takeover path.
- **Rate limits must actually bind.** A failed-login throttle inside a framework router is bypassed when the
  code calls the auth API directly in-process — check the call path, not the config.

## Report

Findings as `file:line — severity (low/med/high/critical) — fix`. High or critical blocks the merge.
