# Proving a billing webhook actually grants the entitlement

A payment integration has three links, and each needs its own probe:

| Link | Probe | What a false green looks like |
|---|---|---|
| checkout created at the price you configured | open the provider's hosted page and read the amount | page shows a price the env never set, or a stale/founding price |
| provider event → handler | `POST` a **signed** event at the endpoint | `200` from an event type the switch does not handle |
| handler → state | read the row, then the UI badge | webhook `200`, no subscription row, account still blocked |

## Do not depend on the hosted checkout UI

The card form is provider-side JavaScript inside cross-origin iframes; in an automation browser it can
render zero inputs after reloads, and a session you created correctly still cannot be paid. That is not
a finding about the product, so do not report it as one — it blocks the last metre, not the integration.
Prove the links separately.

## The signed-event probe (the one that matters)

1. Read the handler's event switch first. `grep 'case "' route.ts` — an event type with no `case`
   returns `200` and writes nothing, which is indistinguishable from success in the logs. If the design
   relies on the checkout-completed event, the synthetic object you create below must be announced as
   that event, not as `subscription.created`.
2. Create the provider objects for real, in test mode, with the minimum viable price (a $0.01 monthly
   price exercises every money path for a cent): customer, then subscription with a test payment method
   and the same metadata the checkout writes (`metadata[userId]`) so the handler's lookup finds it.
3. Sign the payload yourself with the endpoint secret the CLI printed (`whsec_…` is the signing key):

```python
payload = json.dumps(event, separators=(",", ":"))          # the exact bytes you POST
sig = hmac.new(secret.encode(), f"{ts}.{payload}".encode(), hashlib.sha256).hexdigest()
# header: Stripe-Signature: t={ts},v1={sig}
```

Point the event at the **real** subscription id: a handler that re-fetches the object from the provider
(what a correct one does) then validates for free.
4. Assert the state, not the status code: the subscription row (plan, status, period end, price id), then
   the UI badge the customer sees. A `200` plus an empty table is the defect you were looking for.

## Price divergence is the finding that pays for the audit

The number the page renders and the number the provider charges are set in different places (copy vs
price id), and they drift silently: a marketing page advertising one price while the live price id is
another produces a checkout that charges more than the button promised. Compare the provider's
`unit_amount` with the rendered value, and treat any mismatch as a launch blocker — the fix is a lookup
of the price's own amount at render time, not a second constant.

## Clean up in this order

Cancel the subscription → archive the product → deactivate the price → restore `.env` from the backup you
took before editing it → delete any temporary script inside the repo → stop the listener and the dev
server. Leave the account's entitlement rows as they were before the probe, and say in the report what
was created in the provider (test mode only, zero cost).
