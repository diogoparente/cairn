# Next.js 16 App Router + better-auth + Drizzle

Diogo's default for a new product app. One process and one deploy: pages read the database on the
server, forms write through Server Actions, and there is no separate API app to run, proxy or deploy.
`packages/db` and `packages/auth` are untouched by the framework — that is what makes a Vite → Next
swap a one-afternoon job instead of a rewrite.

## Shape

```
apps/web/src/app/            page.tsx per route, layout.tsx, globals.css
apps/web/src/app/api/auth/[...all]/route.ts   better-auth's handler
apps/web/src/lib/queries.ts   server-only reads, returning plain objects
apps/web/src/lib/actions.ts   "use server" writes
apps/web/src/lib/session.ts   getSession() from the cookie
apps/web/src/components/      Server Components by default; "use client" only for forms with local state
packages/db                   schema, migrations, seed
packages/auth                 the shared betterAuth() instance
```

## Order of work

1. `packages/db` first (schema → `drizzle-kit generate` → migrate → seed), then `packages/auth`. Nothing
   in the web app can be proved until rows exist.
2. `apps/web` config: `next.config.ts` with `serverExternalPackages: ["pg"]` and
   `transpilePackages: ["@gbr/db", "@gbr/auth"]`; `postcss.config.mjs` with `plugins: ["@tailwindcss/postcss"]`;
   a tsconfig with `"plugins": [{ "name": "next" }]` and a `@/*` path alias.
3. Auth route: `import { toNextJsHandler } from "better-auth/next-js"` and
   `export const { GET, POST } = toNextJsHandler(auth.handler)` at `app/api/auth/[...all]/route.ts`.
   better-auth serves itself, so the client's baseURL is `window.location.origin` — no proxy, no CORS.
4. `lib/session.ts`: `auth.api.getSession({ headers: await headers() })`. Every write calls it; no write
   ever reads a user id from a form field.
5. `lib/queries.ts`: one async function per screen, returning plain objects. Server Components call them
   directly — there is no fetch layer to keep in sync with the schema.
6. `lib/actions.ts` (`"use server"`): validate session (else `redirect("/login")`), write, then
   `revalidatePath` the page the user lands on. Forms use `action={createPostAction.bind(null, slug)}`
   and keep working with JavaScript disabled.
7. Pages: `async function Page({ params }: { params: Promise<{ slug: string }> })`, then
   `const { slug } = await params`. Missing rows call `notFound()`, not a hand-rolled 404 view.

## Pitfalls

- **`params` is a Promise in Next 16.** `params.slug` is `undefined` and the page renders empty; await it
  first. `searchParams` too.
- **Workspace packages install in isolation, so the web app declares what it imports.** `lib/queries.ts`
  importing `drizzle-orm` without listing it in `apps/web/package.json` fails the build with
  `Module not found: Can't resolve 'drizzle-orm'` even though `packages/db` has it.
- **A root `.env` is invisible to `next` running in `apps/web`.** Same trap as `drizzle-kit`: prefix the
  package scripts with `dotenv -e ../../.env -- next dev`, and point `BETTER_AUTH_URL` / the trusted
  origin at `http://localhost:3000` — an old `:5173`/`:3001` value leaves sign-in silently failing.
- **`pg` belongs in `serverExternalPackages`.** Bundled, the pool breaks in the server runtime;
  `transpilePackages` is required for the workspace TS packages or Next chokes on their source.
- **`revalidatePath` names every surface that shows the same number.** A new post must refresh
  `/community/<slug>`; a comment or like refreshes `/posts/<id>`; completing a lesson refreshes the
  lesson *and* the course page whose progress bar reads `1/6`.
- **`next/image` with `fill` needs a positioned parent plus `sizes`.** `fill` inside a non-`relative`
  box collapses the image to zero height; local covers under `public/` get optimised automatically and
  return `_next/image?url=…` in `currentSrc` — assert `naturalWidth > 0` before believing a screenshot.
- **Biome still chokes on Tailwind and media.** Exclude `**/*.css`, and use an `overrides` entry with
  `a11y.useMediaCaption: "off"` for the lesson player instead of a `biome-ignore` comment (inside JSX it
  is a parse error). `preset: "recommended"`, not `recommended`.
- **`next dev` writes two files into the app.** `next-env.d.ts` is generated noise — gitignore it.
  `apps/web/AGENTS.md` is written by Next itself and says its APIs differ from training data; commit it
  rather than deleting it, or it reappears dirty on every run.
- **`'data' is possibly 'null'` after `notFound()` is install noise.** Those errors clear once `next`
  is a dependency of the package; do not restructure the page to chase them.
- **A route-group move re-paths lint overrides and, in dev, the served HTML.** Once `app/page.tsx`
  becomes `app/(app)/page.tsx`, a `biome.json` override still pointing at `src/app/learn/**` stops
  matching silently and the rule it disabled comes back (a11y caption on the player, here), and the
  running `next dev` keeps serving the pre-move tree — so "the header still shows the old links" reads
  like a broken conditional when nothing is wrong. Re-point every glob at the new path, `rm -rf .next`,
  restart, then judge.

## Making the app private

When the product is login-first (no anonymous browsing at all), the gate belongs in the layout of a
route group, not in each page:

```tsx
// app/(app)/layout.tsx
export default async function PrivateLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  return <>{children}</>;
}
```

- Move every private page under `(app)/` — catalogue, courses, lessons, community, posts. Parentheses are
  invisible to the URL, so `/courses/<slug>` keeps its address. `login/` and `signup/` stay outside.
- The point of putting it in the layout: a route added later is private by default. The mistake it
  designs out is the page that forgets a `getSession()` check.
- `/login` bounces a signed-in visitor back with a client `useEffect` on the auth client's
  `useSession()` → `router.replace("/")`; otherwise the front door stays open behind a valid cookie.
- The header renders the wordmark only when signed out — nav links point at gated routes and would bounce
  the visitor straight back to the form.
- **Say what closing the door costs.** A fully private app has no indexable page, so a product that sells
  something loses search traffic entirely. Offer the split — public landing with programme and price,
  gated academy — instead of silently shipping a login wall.

## Prove it in this order

`bun run build` (the route table must list every page as `ƒ` dynamic, not static), then in a browser:

1. sign up through the real form — the header shows the new name;
2. enrol, open a lesson, mark it complete — then `select count(*) from lesson_progress` for that user;
3. post, comment, like twice (the count returns to where it started);
4. sign out — the composer is replaced by the sign-in prompt, and a guarded action redirects to `/login`;
5. 390 px and 1440 px with `scrollWidth === innerWidth`, and every screen reachable from the header on a
   phone (a `hidden sm:flex` nav strands mobile users on the home page).

## Migrating an existing Vite SPA

Extract `queries.ts` and `actions.ts` first: they are the framework-independent middle. Then the route
files become `app/**/page.tsx` with the same markup, `useLoaderData()` becomes an `await`ed query, form
submit handlers become `action={}` bindings, and `useEffect` fetching disappears. The expensive parts are
the route tree and every client fetch — not the database or auth layers, which do not move at all.
