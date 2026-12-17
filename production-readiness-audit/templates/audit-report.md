# <Product> — security, best-practice and completeness audit

**Date:** <date>
**Scope:** `<org>/<repo>` at `<sha>`, production on `<hosts>`, `<platform>` services.
**Method:** repository read, `<pm> audit`/`outdated`, deployed variables, HTTP probes against production,
asset measurement, roadmap comparison.

---

## Executive summary

1. **<finding>** — <one line of consequence>
2. **<finding>** — …
3. **<finding>** — …
4. **<finding>** — …
5. **<finding>** — …

What is solid: <RLS coverage, tests, CI, signature checks, timing-safe secrets, no secret in git>.

---

## 1. Security

| # | Severity | Finding | Evidence | Fix | Effort |
|---|---|---|---|---|---|
| S1 | Critical | | `probe → result` | | |

**Verified and passing:** <cron 401, webhook 404, unknown tenant 404, permission-gated export, audit without
PII, hashed codes>.

---

## 2. Operations and infrastructure

- Services: <list>, and whether every background job has a scheduler.
- Backups: <retention known or not>; restore documented or not.
- Monitoring: <uptime, error tracking>.
- Platform deadlines: <deprecations with dates>.
- Cost: <what actually costs money, versus what the owner believes>.

---

## 3. Code and best practices

**Strong:** <typing, gates, tests, single source of truth for price, i18n parity>.

**Gaps:** <scaffold apps, missing runbooks, no e2e>.

---

## 4. Performance, SEO, accessibility

- Weight: <HTML>, <JS+CSS>, <images>.
- SEO: robots, sitemap count, one `h1`, `lang`, meta description, structured data.
- A11y: `alt` coverage, form labelling, contrast if measured.

---

## 5. Features still incomplete

- Roadmap: <n> closed / <n> open. Blocking the sale: <list>.
- Known gaps: <pending states without expiry, plans screen, invoicing>.

---

## 6. Recommended plan, in order

1. **Today:** <the finding that makes a shipped feature unusable>.
2. **This week:** <security and configuration>.
3. **Next two weeks:** <legal, monitoring, backups, scheduler>.
4. **Later:** <hardening and parity items>.
