import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'node prisma/seed.js',
  },
  datasource: {
    // Tidak memakai env('DATABASE_URL') supaya `prisma generate` (postinstall)
    // tetap jalan sebelum file .env dibuat. migrate/seed tetap butuh nilai asli.
    url: process.env.DATABASE_URL ?? '',
  },
});
