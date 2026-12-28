// Regresi keamanan: autentikasi, otorisasi, error tanpa bocoran, header, rate limit.
import 'dotenv/config';
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

const token = (role, rahasia = process.env.JWT_SECRET) =>
  jwt.sign({ role, nama: 'Uji' }, rahasia, { subject: '999999', expiresIn: '5m' });

async function panggil(method, path, { token: t, body, headers } = {}) {
  const res = await fetch(baseUrl + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}), ...headers },
    body,
  });
  return { status: res.status, headers: res.headers, body: await res.json().catch(() => null) };
}

describe('autentikasi dan otorisasi', () => {
  test('tanpa token: 401 BUTUH_LOGIN', async () => {
    const res = await panggil('GET', '/alat');
    assert.equal(res.status, 401);
    assert.equal(res.body.error.kode, 'BUTUH_LOGIN');
  });

  test('token ditandatangani rahasia lain: 401', async () => {
    const res = await panggil('GET', '/alat', { token: token('laboran', 'rahasia-palsu') });
    assert.equal(res.status, 401);
    assert.equal(res.body.error.kode, 'TOKEN_TIDAK_VALID');
  });

  test('token tanpa tanda tangan (alg none): 401', async () => {
    const tanpaTtd = jwt.sign({ role: 'laboran', sub: '1' }, null, { algorithm: 'none' });
    const res = await panggil('GET', '/alat', { token: tanpaTtd });
    assert.equal(res.status, 401);
  });

  test('mahasiswa mengakses endpoint laboran: 403', async () => {
    const t = token('mahasiswa');
    assert.equal((await panggil('POST', '/alat', { token: t, body: '{}' })).status, 403);
    assert.equal((await panggil('GET', '/users', { token: t })).status, 403);
    assert.equal((await panggil('GET', '/statistik', { token: t })).status, 403);
    assert.equal((await panggil('DELETE', '/kategori/1', { token: t })).status, 403);
  });

  test('laboran tidak bisa mengajukan peminjaman: 403', async () => {
    const res = await panggil('POST', '/peminjaman', { token: token('laboran'), body: '{}' });
    assert.equal(res.status, 403);
  });
});

describe('penanganan error', () => {
  test('JSON rusak: 400 tanpa stack trace', async () => {
    const res = await panggil('POST', '/auth/register', { body: '{bukan json' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.kode, 'JSON_TIDAK_VALID');
    assert.doesNotMatch(JSON.stringify(res.body), /at .*\.js/);
  });

  test('route tidak dikenal: 404', async () => {
    const res = await panggil('GET', '/tidak-ada');
    assert.equal(res.status, 404);
    assert.equal(res.body.error.kode, 'TIDAK_DITEMUKAN');
  });

  test('validasi register: 422 dengan daftar field', async () => {
    const res = await panggil('POST', '/auth/register', { body: JSON.stringify({ email: 'bukan-email' }) });
    assert.equal(res.status, 422);
    const field = res.body.error.detail.map((d) => d.field).sort();
    assert.deepEqual(field, ['email', 'nama', 'nim', 'password']);
  });
});

describe('header keamanan dan rate limit', () => {
  test('helmet aktif dan X-Powered-By disembunyikan', async () => {
    const res = await panggil('GET', '/');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-powered-by'), null);
  });

  test('CORS hanya mengizinkan origin front end', async () => {
    const izin = process.env.CORS_ORIGIN?.split(',')[0].trim() || 'http://localhost:5173';
    const ok = await panggil('GET', '/', { headers: { Origin: izin } });
    assert.equal(ok.headers.get('access-control-allow-origin'), izin);
    const asing = await panggil('GET', '/', { headers: { Origin: 'https://situs-asing.example' } });
    assert.equal(asing.headers.get('access-control-allow-origin'), null);
  });

  test('login gagal lebih dari 10 kali dalam 15 menit: 429', async () => {
    let terakhir;
    for (let i = 0; i < 11; i += 1) {
      // body tidak valid (422) juga dihitung sebagai percobaan gagal
      terakhir = await panggil('POST', '/auth/login', { body: JSON.stringify({ email: 'x' }) });
    }
    assert.equal(terakhir.status, 429);
    assert.equal(terakhir.body.error.kode, 'TERLALU_BANYAK_PERCOBAAN');
  });
});
