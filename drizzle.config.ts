import { defineConfig } from 'drizzle-kit';

// drizzle-kit runs in Node (locally / in CI), not on the edge, so it reads
// DATABASE_URL from the process env — see .env.example.
export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL! },
});
