// Pengujian skema Joi (tidak butuh database).
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { OPSI_VALIDASI, buatPeminjaman, register, simpanAlat, tolakPeminjaman } from '../src/utils/skema.js';

const cek = (skema, data) => skema.validate(data, OPSI_VALIDASI);
const pesanField = (hasil, field) => hasil.error?.details.find((d) => d.path.join('.') === field)?.message;

const pengajuanValid = () => ({
  keperluan: 'Praktikum jaringan komputer',
  tanggalPinjam: '2030-01-10',
  tanggalRencanaKembali: '2030-01-12',
  items: [{ alatId: 1, jumlah: 2 }],
});

describe('skema buatPeminjaman', () => {
  test('data valid lolos dan tanggal diubah menjadi Date', () => {
    const { error, value } = cek(buatPeminjaman, pengajuanValid());
    assert.equal(error, undefined);
    assert.ok(value.tanggalPinjam instanceof Date);
  });

  test('items kosong ditolak dengan pesan khusus', () => {
    const hasil = cek(buatPeminjaman, { ...pengajuanValid(), items: [] });
    assert.equal(pesanField(hasil, 'items'), 'Pilih minimal satu alat.');
  });

  test('alat yang sama dua kali ditolak', () => {
    const hasil = cek(buatPeminjaman, {
      ...pengajuanValid(),
      items: [{ alatId: 1, jumlah: 1 }, { alatId: 1, jumlah: 2 }],
    });
    assert.match(pesanField(hasil, 'items.1'), /tidak boleh dipilih dua kali/);
  });

  test('tanggal kembali sebelum tanggal pinjam ditolak', () => {
    const hasil = cek(buatPeminjaman, { ...pengajuanValid(), tanggalRencanaKembali: '2030-01-09' });
    assert.equal(pesanField(hasil, 'tanggalRencanaKembali'), 'Tanggal kembali tidak boleh sebelum tanggal pinjam.');
  });

  test('keperluan kurang dari 10 karakter ditolak', () => {
    const hasil = cek(buatPeminjaman, { ...pengajuanValid(), keperluan: '  pinjam  ' });
    assert.equal(pesanField(hasil, 'keperluan'), 'Jelaskan keperluan minimal 10 karakter.');
  });

  test('jumlah 0 dan lebih dari 10 ditolak, semua error dilaporkan sekaligus', () => {
    const hasil = cek(buatPeminjaman, {
      ...pengajuanValid(),
      items: [{ alatId: 1, jumlah: 0 }, { alatId: 2, jumlah: 11 }],
    });
    assert.equal(pesanField(hasil, 'items.0.jumlah'), 'Jumlah minimal 1');
    assert.equal(pesanField(hasil, 'items.1.jumlah'), 'Jumlah maksimal 10');
  });

  test('field yang tidak dikenal dibuang (mis. status, peminjamId)', () => {
    const { error, value } = cek(buatPeminjaman, { ...pengajuanValid(), status: 'DISETUJUI', peminjamId: 99 });
    assert.equal(error, undefined);
    assert.equal(value.status, undefined);
    assert.equal(value.peminjamId, undefined);
  });
});

describe('skema register', () => {
  const daftarValid = () => ({ nama: 'Mahasiswa Uji', email: 'Uji@SiPinjam.test', nim: '2201999', password: 'rahasia123' });

  test('email diubah ke huruf kecil dan domain .test diterima', () => {
    const { error, value } = cek(register, daftarValid());
    assert.equal(error, undefined);
    assert.equal(value.email, 'uji@sipinjam.test');
  });

  test('role tidak bisa diselundupkan lewat body', () => {
    const { value } = cek(register, { ...daftarValid(), role: 'laboran' });
    assert.equal(value.role, undefined);
  });

  test('password kurang dari 8 karakter dan NIM berisi huruf ditolak', () => {
    const hasil = cek(register, { ...daftarValid(), password: 'pendek', nim: '22A01' });
    assert.equal(pesanField(hasil, 'password'), 'Password minimal 8 karakter');
    assert.equal(pesanField(hasil, 'nim'), 'NIM hanya boleh berisi angka');
  });
});

describe('skema simpanAlat dan tolakPeminjaman', () => {
  test('kondisi default "baik" dan stok negatif ditolak', () => {
    const alat = { kode: 'JAR-099', nama: 'Router Uji', stokTotal: 3, kategoriId: 1, laboratoriumId: 1 };
    assert.equal(cek(simpanAlat, alat).value.kondisi, 'baik');
    assert.equal(pesanField(cek(simpanAlat, { ...alat, stokTotal: -1 }), 'stokTotal'), 'Stok total minimal 0');
  });

  test('catatan penolakan wajib diisi', () => {
    assert.equal(pesanField(cek(tolakPeminjaman, {}), 'catatanLaboran'), 'Catatan laboran wajib diisi');
  });
});
