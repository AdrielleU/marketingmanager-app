import { defineConfig, env } from 'prisma/config';

// Prisma 7 no longer reads .env itself. Load it when present (CI sets the variables directly).
try {
  process.loadEnvFile();
} catch {}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: { url: env('DATABASE_URL') },
});
