# RLS + runtime role recipe

The working shape, distilled. Read `~/projects/teamdock/packages/db/src/tenant-session.ts` and
`runtime-role.ts` for the full implementation.

## Settings and scopes

```ts
// transaction-local: `true` = local. Never session-local (shared pool).
await tx.execute(sql`select set_config('app.organization_id', ${orgId}, true)`);

// verify before running the callback, or isolation silently degrades to "no rows" / "everything"
const scope = await currentScope(tx);
if (scope.organizationId !== orgId) throw new TenantScopeError('could not establish tenant scope');
```

Scopes, each its own helper that opens a transaction, sets the setting, verifies, then runs `fn`:

| Helper | Setting | Allowed reads/writes |
| --- | --- | --- |
| `withTenant(tx, orgId, fn)` | `app.organization_id` | everything, org-scoped |
| `withWorkspaceLookup(tx, slug, fn)` | `app.tenant_slug` | the tenant row for that slug + public catalogue tables |
| `withStorefront(tx, businessId, fn)` | `app.business_id` | anonymous reads of that business; inserts only for its own bookings/orders/customers |
| `withUserScope(tx, userId, fn)` | `app.user_id` | the signed-in user's own memberships only (pre-tenant: switcher, sign-in) |

## Policies

```sql
CREATE POLICY "bookings_select_tenant" ON "bookings" AS PERMISSIVE FOR SELECT
  TO public USING ("bookings"."organization_id" = nullif(current_setting('app.organization_id', true), ''));
```

- `nullif(..., '')` because an unset custom setting reads as `''`, not `NULL`.
- Tenant-row policies OR the pre-tenant scopes onto the tenant scope: a slug match for workspace lookup, a
  membership subquery for the user scope.
- Child tables (e.g. `role_permissions`) scope through a subquery on the parent's `organization_id`
  rather than duplicating the column.
- Append-only tables get no UPDATE/DELETE grant **and** a trigger that raises for the owner too.

## Runtime role (idempotent, run on deploy and in the test harness)

```sql
grant connect on database <db> to <app_role>;
grant usage on schema public to <app_role>;
grant select, insert, update, delete on all tables in schema public to <app_role>;
grant usage, select on all sequences in schema public to <app_role>;
alter default privileges in schema public grant select, insert, update, delete on tables to <app_role>;
-- FORCE RLS over every table the schema marked RLS-enabled
for t in (select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
          where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity)
loop execute format('alter table public.%I force row level security', t.relname); end loop;
```

The app's `DATABASE_URL` uses this role; `DATABASE_MIGRATION_URL` (owner) is used only by drizzle-kit.
A superuser bypasses RLS regardless of FORCE, so the app must never connect as one.

## The test that proves it

Harness: migrate as owner, then `applyRuntimeRoleSetup({ create: true, password })`, and expose **two**
handles — `db` (owner, fixtures only) and `appDb` (runtime role, every assertion).

For every tenant table, as `appDb`: read another org's row → 0 rows; insert with a foreign
`organization_id` → error; update/delete a foreign row → 0 rows affected. Loop the table list from
`pg_class`/`information_schema` so a new table cannot skip the check, and assert the count of covered
tables matches the count of RLS-enabled tables.

## Migration reality

- After a schema rewrite, delete the migration folder and generate **one** baseline; local DBs are
  disposable, production gets a `pg_dump` first and a written mapping if it holds real rows.
- Renaming the setting namespace (`teamdock.*` → the product's own) is a grep-and-replace across schema,
  services, tests and the migration. A leftover key fails open quietly — the policy compares to `''` — so
  assert one cross-tenant read after the rename.
