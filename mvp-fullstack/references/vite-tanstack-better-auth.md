# Bun workspaces + Vite/TanStack Router + Hono + better-auth + Drizzle

A product skeleton for the stack Diogo asks for by name (*"a mesma stack: better-auth, tanstack router,
vite, react, postgres"*). Same class as this skill, different furniture from the Fastify/Neon build: a Bun
monorepo, a Vite SPA instead of a Next app, and better-auth owning the session.

**This is the variant, not the default.** Diogo's own products are Next.js, and a build started here is
likely to be re-cut as `references/next-app-router-better-auth.md` once he sees it — confirm the framework
before scaffolding, and keep `packages/db` / `packages/auth` framework-agnostic so the swap stays cheap.

## Shape

```
apps/web        Vite SPA — routes in src/routes (file-based), TanStack Router
apps/api        Hono on Bun — better-auth handler + REST
auth            packages/auth — one betterAuth() instance shared by the API
packages/db     Drizzle schema, migrations, seed
```

The SPA calls `/api` on its own origin; Vite proxies to the API in dev. That keeps the session cookie
first-party and removes CORS-with-credentials from the problem.

## Order of work

1. Root `package.json` (`"workspaces": ["apps/*", "packages/*"]`), `tsconfig.base.json`, `biome.json`,
   `.env.example`, then `.env` with a generated secret.
2. `packages/db` first: schema files under `src/schema/`, a barrel, `drizzle.config.ts`, then
   `generate` → `migrate` → `seed`. Nothing else can be verified until rows exist.
3. `packages/auth`: `betterAuth({ database: drizzleAdapter(db, { provider: "pg", schema: { user, session,
   account, verification } }) })`. The four better-auth tables are a contract — spell the columns exactly
   (`email_verified`, `expires_at`, `account_id`, `provider_id`); renaming one breaks sign-in silently.
4. `apps/api`: mount `auth.handler(c.req.raw)` on `GET|POST /api/auth/*` before the REST routes, and mount
   every `/api` route through one router so the prefix exists once.
5. `apps/web`: Vite + `tanstackRouter({ target: "react" })` **before** `react()` in the plugins array, then
   `tailwindcss()`. Proxy in `vite.config.ts`:
   `server.proxy = { "/api": { target: "http://localhost:3001" } }`.
6. Verify, in this order: `curl` the guarded writes without a cookie (must be 401), sign up through the real
   form in a browser, then walk one full product path (enrol → open a lesson → mark complete → post →
   comment → like) and count the rows in SQL.

## Pitfalls

- **Bun installs per package, not to the root.** A workspace package that imports a library it did not
  declare fails at runtime with `Cannot find package 'drizzle-orm'` even though the root tree resolved it;
  `@types/bun` missing in a package gives `TS2688: Cannot find type definition file for 'bun'`. Add the
  dependency to that package's `package.json` and run `bun install` inside it.
- **A root `.env` is invisible to a script running in a package directory.** `drizzle-kit` reports
  `Please provide required params for Postgres driver: url: ''` and the seed throws `DATABASE_URL is not
  set`. Prefix the package scripts: `dotenv -e ../../.env -- drizzle-kit migrate`.
- **Resetting the dev database needs both schemas dropped.** `drop schema public cascade` leaves
  `drizzle.__drizzle_migrations` behind, so `drizzle-kit migrate` prints *applied successfully* and creates
  zero tables. `drop schema if exists drizzle cascade` as well, then migrate.
- **A Hono guard that throws returns 500 unless `app.onError` maps it.** `requireUser` throwing an
  `HttpError(401)` surfaces as a 500, which reads as a server bug instead of "sign in first". Register
  `app.onError((err, c) => err instanceof HttpError ? c.json({ error: err.message }, err.status) : …)` and
  type the status as `ContentfulStatusCode` — a bare `number` fails the overload.
- **better-auth in a SPA wants `window.location.origin` as the client baseURL**, not the API's port: the
  request goes through the Vite proxy, the cookie lands on the page's own host, and `trustedOrigins` on the
  server lists the dev origin (`http://localhost:5173`).
- **TanStack Router file names decide nesting.** `community.$slug.posts.$postId.tsx` becomes a child of
  `community.$slug.tsx` and renders nothing unless that parent has an `<Outlet/>`. Give the detail page its
  own flat path (`posts.$postId.tsx`) and link to it. `routeTree.gen.ts` is generated on build/dev —
  gitignore it.
- **Biome chokes on the CSS it did not write.** A Tailwind `@theme` block fails the CSS parser and aborts
  formatting (`Tailwind-specific syntax is disabled`); exclude `**/*.css` and let Tailwind own it. Use
  `rules.preset: "recommended"` (the `recommended` key is deprecated), and never put a `biome-ignore`
  comment inside a JSX ternary's parentheses — it is a parse error; disable the rule for that file in
  `overrides` instead.
- **Seed demo members with better-auth's own hasher** (`import { hashPassword } from "better-auth/crypto"`)
  and insert the `account` row with `providerId: "credential"`, or the login created in the seed cannot sign
  in. Keep the demo password in one constant and print it at the end of the seed.
- **`select count(*) from user` counts the current role, not the table.** `user` is a reserved word in
  Postgres; quote it (`from "user"`) when verifying seeded rows, or the count silently reads 1.
- **Writes that can repeat are idempotent by constraint**: unique `(user_id, lesson_id)` with
  `onConflictDoUpdate` for progress, unique `(user_id, course_id)` plus `onConflictDoNothing` for enrolment,
  and likes as a toggle that deletes the row and recounts — two clicks must leave the count where it was.

## What a course-and-community product needs beyond this skeleton

Name these before the demo, because the skeleton makes them look done: a paywall (enrolment is free until a
checkout exists), real video (public sample MP4s are placeholders; production wants upload, transcode and
signed URLs), moderation (delete/edit, reports), an admin surface so courses are not created in SQL, and
email verification/recovery on top of better-auth.
