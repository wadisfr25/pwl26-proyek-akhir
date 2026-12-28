import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../generated/prisma/client.ts';

// Prisma 7 terhubung ke MySQL lewat driver adapter (paket mariadb).
function buatAdapter() {
  if (!process.env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL belum diatur. Salin backend/.env.example menjadi backend/.env lalu isi nilainya.',
    );
  }
  const url = new URL(process.env.DATABASE_URL);
  // MySQL 8 memakai autentikasi caching_sha2_password; tanpa SSL, driver perlu
  // izin mengambil public key server agar bisa login.
  if (!url.searchParams.has('allowPublicKeyRetrieval')) {
    url.searchParams.set('allowPublicKeyRetrieval', 'true');
  }
  return new PrismaMariaDb(url.toString());
}

// Satu instance PrismaClient untuk seluruh aplikasi.
const prisma = new PrismaClient({ adapter: buatAdapter() });

export default prisma;
