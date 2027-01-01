---
name: principle-scalability
description: "Apply when a change touches data, queries, queues or limits: does it hold at 100×?"
disable-model-invocation: true
version: 1.1.0
author: Diogo Parente
license: MIT
metadata:
  hermes:
    tags: [dph, scalability, database, queues, performance, architecture]
    related_skills: [dph-mode, principle-verification, system-design, ddia-systems, clean-architecture]
---

# Scalability — make it hold at 100×

A dph principle. Apply it on any schema, query, endpoint, job or cache change — and on any surface that
will see more load.

## The checks

1. **Model the data first.** Every list has a query pattern and an index that serves it; check the plan
   (`EXPLAIN`) for the hot path instead of guessing.
2. **No N+1.** Batch with a join or `in (…)`; count the queries a page issues in a test.
3. **Every list is bounded:** pagination with a cursor, `LIMIT`, no unbounded `SELECT` and no unbounded loop.
4. **Bound every wait:** timeouts, retries with backoff, idempotency keys on writes that can retry.
5. **Side effects go through the outbox / queue.** Email, SMS, webhooks and payments do not run inline when
   they can be deferred; handlers are idempotent.
6. **Stateless app servers.** No in-process state that must survive a restart; sessions, cache and files live
   externally.
7. **A cache has a rule:** key, TTL, invalidation — and it is written down.
8. **Backpressure exists:** rate limits and quotas on the endpoints that matter; slow dependencies fail fast
   instead of hanging the request.
9. **Tenant isolation is structural:** RLS at the DB, every query scoped by tenant.
10. **Migrations are additive, reversible and lock-aware** — big tables one step at a time.
11. **Do the capacity math:** rows × size, requests/s, p95 payload — write the number down.
12. **Measure before optimising** (explain the number); but never ship a known unbounded path.

## Pitfalls

- **Offset pagination on a big table** degrades linearly — use a cursor (id + ordering key).
- **`count(*)` on every page render** — count once, cache it, or drop it.
- **Missing index on a foreign key or the `where` column** — the query is fine with 100 rows and dead at 100k.
- **A loop that awaits inside it** — fan-out one by one is N round trips; batch or parallelise with a bound.
- **Retry without idempotency** — a timeout followed by a retry is how a payment happens twice.

## Checklist

- [ ] the hot query has an index and its plan was read
- [ ] every list is paginated and bounded
- [ ] no N+1; query count checked
- [ ] side effects are queued and idempotent; waits are bounded
- [ ] rate limit / quota on the exposed endpoint
- [ ] the capacity number is written down
