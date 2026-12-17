# Append-only evidence ledger (records with a server-side hash chain)

For anything a third party may later dispute — clock-ins, approvals, deliveries, invoices, audit trails —
the record has to be (a) never edited, (b) provably unchanged, (c) correctable without destroying the
original. This is the schema and the checks that deliver that. It applies to any "who did what, when,
where" table, not just time clocks.

## Table shape

```
records(
  id uuid pk,
  company_id uuid, subject_id uuid,          -- tenant + the person/entity the chain belongs to
  kind text, at timestamptz,                 -- what the actor claims happened, and when
  received_at timestamptz,                   -- server clock, set at insert
  lat/lon numeric(9,6) null, accuracy_m numeric(6,1) null, distance_m int null, site_ok bool,
  source text,                               -- 'app' | 'manual' | 'correction'  (never a mutation)
  client_id text, device_id text,            -- idempotency key + device that submitted it
  client_seal text,                          -- the device's own seal: evidence, NOT authority
  prev_server_seal text, server_seal text,   -- the chain
  corrects_id uuid null, note text null,
  unique (subject_id, client_id)
)
audit_log(company_id, actor_type, actor_id, action, target_table, target_id, payload jsonb, created_at)
```

## Seal

```
server_seal = 'sv1-' || sha256(prev_server_seal | subject_id | kind | at.toISOString()
                               | received_at.toISOString() | lat.toFixed(6) | lon.toFixed(6) | source)[:24]
prev = last seal of that subject, ordered by (received_at, id); 'genesis' for the first
```

- Compute it **inside the insert transaction**, under
  `select pg_advisory_xact_lock(hashtext(subject_id))`: two concurrent inserts must not read the same
  `prev` and fork the chain.
- Store `received_at` as a JS `Date` (millisecond precision) and recompute the seal from the stored values
  when verifying — a `timestamptz` carrying microseconds serialises differently and reports a false break.
- Read the previous seal per subject, never globally: chains are independent per person.

## API surface

| Route | Behaviour |
|---|---|
| `POST /v1/records` | validates, computes `distance_m`/`site_ok`, seals, inserts; `201` created / `200` when `client_id` repeats, returning the stored row and its seal |
| `GET /v1/admin/records` | per subject and month, originals and corrections together |
| `POST /v1/admin/records/:id/corrections` | **inserts a new row** with `source='correction'`, `corrects_id`, `note=reason`; writes `audit_log`; the original is never touched |
| `GET /v1/admin/verify-chain` | recomputes every seal of a subject from the stored columns, returns `{ok, brokenAt?, checked}` |

Reject an `at` more than a few minutes in the future (`422`); accept late records but tag them
(`note='late record'`) instead of refusing them — an offline device is not an attacker.

## What this proves, and what it does not

- Proves: nobody edited or deleted an old row without the application noticing, including a DBA
  hand-editing SQL — verification reports the first broken id.
- Does **not** prove: that the actor was where they claimed, or that the database owner did not rewrite
  the whole chain from that point on. Say this out loud in the README. Real non-repudiation needs an
  external anchor (timestamping authority, signed export, append-only storage) — a later phase, not a
  claim to make today.
- Keep the device seal (it shows the payload the device submitted) but never treat it as the source of
  truth: the server recomputes and signs its own.

## Export

Give the disputed-record artefact a fixed header with `;` separators and quote every field, including the
day's last `server_seal`. For Portuguese working-time records the legal minimum is start, end,
interruptions, per-day and per-week totals plus the location evidence — keep the column set explicit in
`docs/` so a buyer can check it against the statute themselves.
