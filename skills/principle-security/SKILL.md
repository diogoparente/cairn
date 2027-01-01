---
name: principle-security
description: "Apply when a change touches auth, money, user data or tenancy: can it be broken?"
disable-model-invocation: true
---

# Security — the gate

The security principle of dph. It applies to any codebase, any language, any runtime — on any change
that touches auth, sessions, money, user data, uploads, tenancy, webhooks or dependencies, and before a
launch. For changes that cross no trust boundary, say so and skip it.

## The base (pstack principles)

- **principle-boundary-discipline** — validate, narrow types and handle errors exactly where data crosses
  a system boundary; inside, trust the types. Transport and framework types stay out of the public surface.
- **principle-type-system-discipline** — external data (JSON, RPC, CLI args, config, env, database rows)
  is untyped until a parse function at the boundary returns the typed model; brand semantic primitives
  (ids, amounts, tokens) so they cannot be swapped.
- **principle-attack-the-premise** — when guards that share one premise keep being bypassed, test the
  premise instead of adding another guard.
- **principle-encode-lessons-in-structure** — every finding that repeats becomes a check (a test, a lint
  rule, a typed wrapper), not a reminder.
- **principle-fix-root-causes** — reproduce first, then fix the first state that was wrong.

## The checks

1. **Authorization on every query.** Every server action / route verifies the session and that the row
   belongs to the user or tenant (RLS or an explicit `WHERE user_id = …`). Never trust a client-supplied id.
2. **Secrets.** Environment only — not in git, not in client-exposed prefixes, not in logs. `.env*`
   ignored. On a leak: rotate, then record it.
3. **Input validation at every boundary.** A schema (zod or equivalent) on every body and query param.
4. **SQL.** Parameterised only; check any raw query for user input.
5. **XSS.** No raw HTML injection from user input; sanitise rich text.
6. **Sessions / CSRF.** httpOnly · secure · sameSite cookies; the session is checked server-side on every
   request — middleware alone is not enough.
7. **Open redirects.** Never redirect to an unvalidated `next`/`return` parameter — allow a known prefix.
8. **Rate limits and webhook signatures.** Login / OTP / reset / checkout / contact endpoints are
   limited; every webhook verifies its signature.
9. **Payments.** Amounts computed server-side from the stored plan, never from the client; idempotent
   webhook handlers; test keys never in production.
10. **PII in logs and errors.** No emails, tokens or full objects in logs; error responses leak no stack
    trace or SQL.
11. **Dependencies.** `audit` clean on high/critical; no package for a one-liner.
12. **Multi-tenancy.** Row-level isolation enabled and tested; every admin route role-gated and tested
    with a non-admin session.

## How to run the review

- Start from the diff, not from the whole repo, unless it is a whole-repo audit.
- Grep the diff for the risky patterns: `env`, client-exposed prefixes, raw HTML injection, string-built
  SQL, redirects, outbound `fetch`.
- Confirm each of the 12 or mark it "not applicable" — never skip silently.
- Findings as `file:line — severity (low/med/high/critical) — fix`. High or critical blocks the merge.

## Pitfalls that keep coming back

- **Request headers are attacker input.** `Host`, `x-forwarded-host` and `x-forwarded-for` are set by the
  client unless a trusted proxy overwrites them. Never build absolute links from them; never key a rate
  limit on them.
- **Email match is not proof of identity.** An action that treats "this email already has a row" as
  ownership, or a first sign-in that activates an allow-listed address without mailbox verification, is an
  account-takeover path.
- **Rate limits must actually bind.** A throttle inside a framework router is bypassed when code calls
  the auth API directly in-process — check the call path, not the config.

## Done when

- [ ] all 12 checks answered or marked not applicable
- [ ] no high/critical finding open
- [ ] gateway / boundary input parsed into typed models
- [ ] no secrets or PII in logs, errors or client bundles
