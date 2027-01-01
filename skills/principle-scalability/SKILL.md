---
name: principle-scalability
description: "Apply when a change touches data, queries, queues or limits: does it hold at 100×?"
disable-model-invocation: true
---

# Scalability — make it hold at 100×

The scalability principle of dph. It applies to any codebase, any language, any runtime — on any change
that touches a schema, a query, a list, a job, a cache, a rate limit or a migration.

## The base (pstack principles)

- **principle-foundational-thinking** — get the data shape right first; trace every access pattern and
  pick structures that match the dominant paths.
- **principle-model-the-domain** — encode the domain in data (state machine, typed model, keyed map)
  instead of scattering branches; make invalid states unrepresentable.
- **principle-boundary-discipline** — parse raw input into domain types at the boundary; business logic
  stays pure.
- **principle-explain-the-number** — write the capacity number down before you trust a performance claim;
  name the resource or code path that bounds it.
- **principle-make-operations-idempotent** — every state-changing operation converges however many times
  it runs and wherever the previous run stopped.
- **principle-separate-before-serializing-shared-state** — when actors share a write target, ask first
  whether they need a shared object at all.
- **principle-type-system-discipline** — brand semantic primitives; external data is untyped until parsed.

## The checks

1. **Model the data first.** Every list has a query pattern and an index that serves it; check the query
   plan for the hot path instead of guessing.
2. **No N+1.** Batch with a join or `IN (…)`; a test can count the queries a page issues.
3. **Every list is bounded:** pagination by cursor or key, `LIMIT`, no unbounded `SELECT`, no unbounded loop.
4. **Bound every wait:** timeouts, retries with backoff, idempotency keys on writes that can retry.
5. **Side effects go through a queue or an outbox.** Email, webhooks, jobs and payments do not run inline
   when they can be deferred; handlers are idempotent.
6. **Stateless app servers.** No in-process state that must survive a restart; sessions, cache and files
   live externally.
7. **A cache has a rule:** key, TTL, invalidation — written down.
8. **Backpressure exists:** rate limits and quotas on the endpoints that matter; slow dependencies fail
   fast instead of hanging the request.
9. **Tenant isolation is structural:** enforced at the data layer, every query scoped.
10. **Migrations are additive, reversible and lock-aware** — big tables one step at a time.
11. **Do the capacity math:** rows × size, requests/s, p95 payload — write the number down.
12. **Measure before optimising**, but never ship a known unbounded path.

## Pitfalls

- **Offset pagination on a big table** degrades linearly — use a cursor (id + ordering key).
- **`count(*)` on every page render** — count once, cache it, or drop it.
- **Missing index on a foreign key or the `WHERE` column** — fine with 100 rows, dead at 100k.
- **A loop that awaits inside it** — fan-out one by one is N round trips; batch or bound the parallelism.
- **Retry without idempotency** — a timeout followed by a retry is how a payment happens twice.

## Done when

- [ ] the hot query has an index and its plan was read
- [ ] every list is paginated and bounded
- [ ] no N+1; query count checked
- [ ] side effects queued and idempotent; waits bounded
- [ ] rate limit / quota on the exposed endpoint
- [ ] the capacity number is written down
