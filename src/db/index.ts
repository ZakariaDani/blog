import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

/**
 * Cloudflare hands secrets to the request, not to `process.env` — they live on
 * `locals.runtime.env`. In `astro dev` the platform proxy fills that from .env,
 * so one accessor covers both. A TCP `pg` driver cannot run here; the Neon HTTP
 * driver is what makes this work on the edge.
 */
export function getDb(locals: App.Locals) {
  const url = locals.runtime?.env?.DATABASE_URL ?? process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  return drizzle(neon(url), { schema });
}

export function getEnv(locals: App.Locals, key: string): string | undefined {
  return (locals.runtime?.env as Record<string, string> | undefined)?.[key] ?? process.env[key];
}
