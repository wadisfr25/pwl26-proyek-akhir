import HttpError from './HttpError.js';

// Membaca query halaman, ukuran, urutkan, arah (format sama dengan Materi 7).
// Nilai yang salah menghasilkan 400 QUERY_TIDAK_VALID.

function salahQuery(pesan) {
  return new HttpError(400, 'QUERY_TIDAK_VALID', pesan);
}

function bacaBulat(nilai, nama, bawaan, min, max) {
  if (nilai === undefined || nilai === '') return bawaan;
  const angka = Number(nilai);
  if (typeof nilai !== 'string' || !Number.isInteger(angka) || angka < min || angka > max) {
    throw salahQuery(`${nama} harus bilangan bulat ${min}–${max}`);
  }
  return angka;
}

export function bacaPaginasi(query, { urutanBoleh, urutanBawaan, arahBawaan = 'asc' }) {
  const halaman = bacaBulat(query.halaman, 'halaman', 1, 1, 100_000);
  const ukuran = bacaBulat(query.ukuran, 'ukuran', 10, 1, 100);

  const urutkan = query.urutkan ?? urutanBawaan;
  if (!urutanBoleh.includes(urutkan)) {
    throw salahQuery(`urutkan harus salah satu dari: ${urutanBoleh.join(', ')}`);
  }
  const arah = query.arah ?? arahBawaan;
  if (arah !== 'asc' && arah !== 'desc') {
    throw salahQuery('arah harus asc atau desc');
  }

  return {
    halaman,
    ukuran,
    skip: (halaman - 1) * ukuran,
    take: ukuran,
    // id sebagai pengurut kedua supaya urutan stabil antar halaman
    orderBy: [{ [urutkan]: arah }, { id: arah }],
  };
}

export function buatMeta({ halaman, ukuran }, total) {
  return { halaman, ukuran, total, totalHalaman: Math.ceil(total / ukuran) };
}

// Filter id opsional, mis. ?kategoriId=2
export function bacaFilterId(nilai, nama) {
  if (nilai === undefined || nilai === '') return undefined;
  return bacaBulat(nilai, nama, undefined, 1, 2_147_483_647);
}

// Filter teks opsional, mis. ?cari=router
export function bacaTeks(nilai, nama, maks = 100) {
  if (nilai === undefined) return undefined;
  if (typeof nilai !== 'string' || nilai.length > maks) {
    throw salahQuery(`${nama} harus teks maksimal ${maks} karakter`);
  }
  return nilai.trim() || undefined;
}

// Filter pilihan opsional, mis. ?status=MENUNGGU
export function bacaPilihan(nilai, nama, pilihan) {
  if (nilai === undefined || nilai === '') return undefined;
  if (!pilihan.includes(nilai)) {
    throw salahQuery(`${nama} harus salah satu dari: ${pilihan.join(', ')}`);
  }
  return nilai;
}
