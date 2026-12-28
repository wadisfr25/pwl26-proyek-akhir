// Pengujian alur peminjaman lewat HTTP ke database sungguhan (DATABASE_URL di .env).
// Tes membuat data uji sendiri (kode/email berawalan unik) dan menghapusnya di akhir,
// jadi tidak bergantung pada data seed. Dilewati jika database tidak bisa dihubungi.
import 'dotenv/config';
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import prisma from '../src/lib/prisma.js';
import { hariIni, geserHari } from '../src/utils/tanggal.js';

async function databaseTersedia() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

const dbSiap = await databaseTersedia();
const tag = `U${Date.now().toString(36).toUpperCase()}`;

let server;
let baseUrl;
let laboran, mhs1, mhs2, kategori, lab;
let tokenLaboran, tokenMhs1, tokenMhs2;

function buatToken(user) {
  return jwt.sign({ role: user.role, nama: user.nama }, process.env.JWT_SECRET, {
    subject: String(user.id),
    expiresIn: '10m',
  });
}

async function panggil(method, path, token, body) {
  const res = await fetch(baseUrl + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
}

let nomorAlat = 0;
function buatAlat(stok) {
  nomorAlat += 1;
  return prisma.alat.create({
    data: {
      kode: `${tag}-${nomorAlat}`,
      nama: `Alat uji ${nomorAlat}`,
      stokTotal: stok,
      stokTersedia: stok,
      kategoriId: kategori.id,
      laboratoriumId: lab.id,
    },
  });
}

// Langsung ke database (tanpa cek stok) supaya bisa menyiapkan kasus stok kurang
function buatPengajuan(items, peminjam = mhs1) {
  return prisma.peminjaman.create({
    data: {
      peminjamId: peminjam.id,
      keperluan: 'Pengujian otomatis',
      tanggalPinjam: new Date(),
      tanggalRencanaKembali: new Date(),
      detail: { create: items.map(([alat, jumlah]) => ({ alatId: alat.id, jumlah })) },
    },
  });
}

const stok = async (alat) => (await prisma.alat.findUnique({ where: { id: alat.id } })).stokTersedia;

// Tutup koneksi database supaya proses tes bisa selesai
after(() => prisma.$disconnect());

describe('alur peminjaman', { skip: !dbSiap && 'database tidak tersedia' }, () => {
  before(async () => {
    const buatUser = (akhiran, role, nim = null) =>
      prisma.user.create({
        data: { nama: `Uji ${akhiran}`, email: `${tag}-${akhiran}@uji.test`.toLowerCase(), nim, password: 'x', role },
      });
    laboran = await buatUser('lab', 'laboran');
    mhs1 = await buatUser('m1', 'mahasiswa', `${Date.now()}1`.slice(-15));
    mhs2 = await buatUser('m2', 'mahasiswa', `${Date.now()}2`.slice(-15));
    kategori = await prisma.kategori.create({ data: { nama: `Kategori ${tag}` } });
    lab = await prisma.laboratorium.create({ data: { nama: `Lab ${tag}`, lokasi: 'Ruang uji' } });
    [tokenLaboran, tokenMhs1, tokenMhs2] = [laboran, mhs1, mhs2].map(buatToken);

    await new Promise((resolve) => {
      server = app.listen(0, resolve);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    const idUser = [laboran, mhs1, mhs2].map((u) => u.id);
    await prisma.peminjaman.deleteMany({ where: { peminjamId: { in: idUser } } }); // detail ikut terhapus (cascade)
    await prisma.alat.deleteMany({ where: { kode: { startsWith: tag } } });
    await prisma.kategori.delete({ where: { id: kategori.id } });
    await prisma.laboratorium.delete({ where: { id: lab.id } });
    await prisma.user.deleteMany({ where: { id: { in: idUser } } });
    await new Promise((resolve) => server.close(resolve));
  });

  test('setujui dengan stok cukup: 200, status DISETUJUI, stok berkurang', async () => {
    const a = await buatAlat(5);
    const b = await buatAlat(3);
    const p = await buatPengajuan([[a, 2], [b, 3]]);

    const res = await panggil('PATCH', `/peminjaman/${p.id}/setujui`, tokenLaboran);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'DISETUJUI');
    assert.equal(res.body.data.diprosesOleh.id, laboran.id);
    assert.equal(await stok(a), 3);
    assert.equal(await stok(b), 0);
  });

  test('setujui dengan stok alat kedua 0: 409 dan seluruh transaksi di-rollback', async () => {
    const a = await buatAlat(5);
    const b = await buatAlat(0);
    const p = await buatPengajuan([[a, 2], [b, 1]]);

    const res = await panggil('PATCH', `/peminjaman/${p.id}/setujui`, tokenLaboran);

    assert.equal(res.status, 409);
    assert.equal(res.body.error.kode, 'STOK_TIDAK_CUKUP');
    const setelah = await prisma.peminjaman.findUnique({ where: { id: p.id } });
    assert.equal(setelah.status, 'MENUNGGU');
    assert.equal(setelah.diprosesOlehId, null);
    assert.equal(await stok(a), 5, 'stok alat pertama tidak boleh berubah');
  });

  test('setujui peminjaman yang sudah disetujui: 409 STATUS_TIDAK_VALID', async () => {
    const a = await buatAlat(5);
    const p = await buatPengajuan([[a, 1]]);
    await panggil('PATCH', `/peminjaman/${p.id}/setujui`, tokenLaboran);

    const res = await panggil('PATCH', `/peminjaman/${p.id}/setujui`, tokenLaboran);

    assert.equal(res.status, 409);
    assert.equal(res.body.error.kode, 'STATUS_TIDAK_VALID');
    assert.equal(await stok(a), 4, 'stok hanya berkurang sekali');
  });

  test('dua persetujuan bersamaan untuk alat berstok 1: hanya satu yang berhasil', async () => {
    const a = await buatAlat(1);
    const p1 = await buatPengajuan([[a, 1]], mhs1);
    const p2 = await buatPengajuan([[a, 1]], mhs2);

    const hasil = await Promise.all([
      panggil('PATCH', `/peminjaman/${p1.id}/setujui`, tokenLaboran),
      panggil('PATCH', `/peminjaman/${p2.id}/setujui`, tokenLaboran),
    ]);

    assert.deepEqual(hasil.map((h) => h.status).sort(), [200, 409]);
    assert.equal(await stok(a), 0, 'stok tidak boleh minus');
  });

  test('kembalikan: stok bertambah lagi dan tanggalDikembalikan terisi', async () => {
    const a = await buatAlat(4);
    const p = await buatPengajuan([[a, 3]]);
    await panggil('PATCH', `/peminjaman/${p.id}/setujui`, tokenLaboran);
    assert.equal(await stok(a), 1);

    const res = await panggil('PATCH', `/peminjaman/${p.id}/kembalikan`, tokenLaboran);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'DIKEMBALIKAN');
    assert.ok(res.body.data.tanggalDikembalikan);
    assert.equal(await stok(a), 4);

    const lagi = await panggil('PATCH', `/peminjaman/${p.id}/kembalikan`, tokenLaboran);
    assert.equal(lagi.status, 409);
  });

  test('ajukan: 201 tanpa mengurangi stok; 409 jika jumlah melebihi stok; 422 jika body salah', async () => {
    const a = await buatAlat(2);
    const body = {
      keperluan: 'Praktikum pengujian otomatis',
      tanggalPinjam: hariIni(),
      tanggalRencanaKembali: geserHari(hariIni(), 2),
      items: [{ alatId: a.id, jumlah: 2 }],
    };

    const ok = await panggil('POST', '/peminjaman', tokenMhs1, body);
    assert.equal(ok.status, 201);
    assert.equal(ok.body.data.status, 'MENUNGGU');
    assert.equal(ok.body.data.detail.length, 1);
    assert.equal(await stok(a), 2);

    const kebanyakan = await panggil('POST', '/peminjaman', tokenMhs1, { ...body, items: [{ alatId: a.id, jumlah: 3 }] });
    assert.equal(kebanyakan.status, 409);
    assert.equal(kebanyakan.body.error.kode, 'STOK_TIDAK_CUKUP');

    const tidakAda = await panggil('POST', '/peminjaman', tokenMhs1, { ...body, items: [{ alatId: 2_000_000_000, jumlah: 1 }] });
    assert.equal(tidakAda.status, 404);

    const salah = await panggil('POST', '/peminjaman', tokenMhs1, { keperluan: 'x', items: [] });
    assert.equal(salah.status, 422);
    assert.equal(salah.body.error.kode, 'VALIDATION_ERROR');
    const field = salah.body.error.detail.map((d) => d.field);
    assert.ok(field.includes('keperluan') && field.includes('items') && field.includes('tanggalPinjam'));

    const terlaluLama = await panggil('POST', '/peminjaman', tokenMhs1, { ...body, tanggalRencanaKembali: geserHari(hariIni(), 15) });
    assert.equal(terlaluLama.status, 422);
    assert.equal(terlaluLama.body.error.detail[0].pesan, 'Lama pinjam maksimal 14 hari.');

    const masaLalu = await panggil('POST', '/peminjaman', tokenMhs1, { ...body, tanggalPinjam: geserHari(hariIni(), -1) });
    assert.equal(masaLalu.status, 422);
    assert.equal(masaLalu.body.error.detail[0].field, 'tanggalPinjam');
  });

  test('kepemilikan dan role: mahasiswa lain 404, mahasiswa tidak bisa setujui (403), tanpa token 401', async () => {
    const a = await buatAlat(2);
    const p = await buatPengajuan([[a, 1]], mhs1);

    assert.equal((await panggil('GET', `/peminjaman/${p.id}`, tokenMhs1)).status, 200);
    assert.equal((await panggil('GET', `/peminjaman/${p.id}`, tokenMhs2)).status, 404);
    assert.equal((await panggil('GET', `/peminjaman/${p.id}`, tokenLaboran)).status, 200);
    assert.equal((await panggil('PATCH', `/peminjaman/${p.id}/setujui`, tokenMhs1)).status, 403);
    assert.equal((await panggil('PATCH', `/peminjaman/${p.id}/batal`, tokenMhs2)).status, 404);
    assert.equal((await panggil('GET', '/peminjaman')).status, 401);

    const milikMhs2 = await panggil('GET', '/peminjaman?ukuran=100', tokenMhs2);
    assert.ok(milikMhs2.body.data.every((x) => x.peminjamId === mhs2.id));
  });

  test('batal oleh pemilik hanya saat MENUNGGU; tolak wajib catatan', async () => {
    const a = await buatAlat(2);
    const p1 = await buatPengajuan([[a, 1]]);
    const batal = await panggil('PATCH', `/peminjaman/${p1.id}/batal`, tokenMhs1);
    assert.equal(batal.status, 200);
    assert.equal(batal.body.data.status, 'DIBATALKAN');
    assert.equal((await panggil('PATCH', `/peminjaman/${p1.id}/batal`, tokenMhs1)).status, 409);

    const p2 = await buatPengajuan([[a, 1]]);
    assert.equal((await panggil('PATCH', `/peminjaman/${p2.id}/tolak`, tokenLaboran, {})).status, 422);
    const tolak = await panggil('PATCH', `/peminjaman/${p2.id}/tolak`, tokenLaboran, { catatanLaboran: 'Alat sedang dikalibrasi' });
    assert.equal(tolak.status, 200);
    assert.equal(tolak.body.data.status, 'DITOLAK');
    assert.equal(tolak.body.data.catatanLaboran, 'Alat sedang dikalibrasi');
  });

  test('alat: ubah stokTotal menggeser stokTersedia, 409 jika jadi minus, hapus alat yang pernah dipinjam 409', async () => {
    const a = await buatAlat(5);
    const p = await buatPengajuan([[a, 3]]);
    await panggil('PATCH', `/peminjaman/${p.id}/setujui`, tokenLaboran); // tersedia 2

    const body = { kode: a.kode, nama: a.nama, stokTotal: 4, kategoriId: kategori.id, laboratoriumId: lab.id };
    const ubah = await panggil('PUT', `/alat/${a.id}`, tokenLaboran, body);
    assert.equal(ubah.status, 200);
    assert.equal(ubah.body.data.stokTersedia, 1);

    const minus = await panggil('PUT', `/alat/${a.id}`, tokenLaboran, { ...body, stokTotal: 2 });
    assert.equal(minus.status, 409);
    assert.equal(minus.body.error.kode, 'STOK_TIDAK_VALID');

    const hapus = await panggil('DELETE', `/alat/${a.id}`, tokenLaboran);
    assert.equal(hapus.status, 409);
    assert.equal(hapus.body.error.kode, 'DATA_MASIH_DIPAKAI');

    const ganda = await panggil('POST', '/alat', tokenLaboran, { ...body, nama: 'Alat kembar' });
    assert.equal(ganda.status, 409);
    assert.equal(ganda.body.error.kode, 'DATA_GANDA');
    assert.equal(ganda.body.error.detail[0].field, 'kode');
  });

  test('GET /alat: paginasi, filter, dan urutkan yang tidak valid', async () => {
    const res = await panggil('GET', `/alat?cari=${tag}&ukuran=2&urutkan=kode&arah=desc`, tokenMhs1);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 2);
    assert.ok(res.body.meta.total >= 2);
    assert.equal(res.body.meta.ukuran, 2);

    const salah = await panggil('GET', '/alat?urutkan=password', tokenMhs1);
    assert.equal(salah.status, 400);
    assert.equal(salah.body.error.kode, 'QUERY_TIDAK_VALID');
  });
});
