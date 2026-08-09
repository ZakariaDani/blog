# Blog

Astro (SSR) + Neon Postgres + Drizzle, deployed to Cloudflare Pages by GitHub Actions.

| Route          | What it does                                        |
| -------------- | --------------------------------------------------- |
| `/`            | Published posts, newest first, read live from Neon   |
| `/blog/[slug]` | One post, markdown rendered to HTML                  |
| `/admin`       | Password-gated form that inserts a post              |

```
src/db/schema.ts       posts table (Drizzle)
src/db/index.ts        getDb(locals) — Neon HTTP driver, edge-safe
src/pages/             the three routes above
drizzle/               generated SQL migrations (version-controlled)
```

## Local development

```bash
cp .env.example .env   # fill in DATABASE_URL and ADMIN_PASSWORD
npm install
npm run db:migrate     # apply migrations to Neon
npm run dev            # http://localhost:4321
```

`astro dev` reads `.env` through the Cloudflare platform proxy, so the same
`getDb(Astro.locals)` accessor works locally and in production.

## Getting a Neon connection string

1. Create a project at <https://console.neon.tech>.
2. **Connect** → copy the **pooled** connection string (host contains `-pooler`).
3. Keep `?sslmode=require` on the end; paste it into `.env` as `DATABASE_URL`.

The `@neondatabase/serverless` driver talks HTTP, which is the reason this runs
on Cloudflare at all — a TCP driver like `pg` cannot open sockets there.

## Migrations

Schema lives in `src/db/schema.ts`. Never edit the database by hand:

```bash
npm run db:generate    # after editing schema.ts — writes drizzle/NNNN_*.sql
npm run db:migrate     # applies pending migrations to $DATABASE_URL
```

Both run locally against Neon. The deploy does **not** run migrations — run
`db:migrate` yourself before pushing a schema change, so a new column exists
before the code that reads it ships.

## Caching

Every page view is a live query, so the read pages send `Cache-Control`:

| Route          | Header                                             |
| -------------- | -------------------------------------------------- |
| `/`            | `public, max-age=60, stale-while-revalidate=600`    |
| `/blog/[slug]` | `public, max-age=300, stale-while-revalidate=3600`  |
| `/admin`       | `no-store`                                          |

That covers browser caching immediately. Cloudflare's **edge** cache does not
store worker/function responses by default — to get shared caching (one DB hit
per URL per PoP instead of per visitor), add a Cache Rule in the dashboard:
*Caching → Cache Rules*, match `URI Path starts with /blog/` or `equals /`,
set *Eligible for cache* with *Use cache-control header*.

Editing an existing post means readers can see the old version for up to
`max-age`. Bump the numbers down if that bothers you; a published post rarely
changes.

## Secrets: which go where

| Secret                 | Cloudflare Pages env vars | GitHub Actions secrets |
| ---------------------- | ------------------------- | ---------------------- |
| `DATABASE_URL`         | ✅ required (runtime)      | ❌ not needed           |
| `ADMIN_PASSWORD`       | ✅ required (runtime)      | ❌ not needed           |
| `CLOUDFLARE_API_TOKEN` | ❌                         | ✅ required             |
| `CLOUDFLARE_ACCOUNT_ID`| ❌                         | ✅ required             |

The build never queries the database, so the database URL stays out of CI.
Set the two runtime vars in **Pages → Settings → Variables and Secrets** for
both Production and Preview, as *encrypted*.

The API token needs the **Cloudflare Pages: Edit** permission.

## Deploy

Push to `main`. `.github/workflows/deploy.yml` runs `astro check` then
`astro build`; either failing stops the job before the deploy step. On success
it runs `wrangler pages deploy dist --project-name=blog`.
