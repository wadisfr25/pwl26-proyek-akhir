import { useState } from 'react';
import { api } from '../services/api.js';

const PESAN_BERHASIL = {
  setujui: (id) => `Peminjaman #${id} disetujui. Stok alat sudah dikurangi.`,
  tolak: (id) => `Peminjaman #${id} ditolak.`,
  kembalikan: (id) => `Pengembalian peminjaman #${id} dicatat. Stok alat sudah dikembalikan.`,
  batal: (id) => `Pengajuan #${id} dibatalkan.`,
};

// Aksi setujui / tolak / kembalikan / batal. Error aksi disimpan terpisah
// dari error memuat data, supaya daftar tetap tampil saat aksi gagal.
export function useAksiPeminjaman(setelahBerhasil) {
  const [memproses, setMemproses] = useState(null); // id peminjaman yang sedang diproses
  const [errorAksi, setErrorAksi] = useState(null);
  const [pesanAksi, setPesanAksi] = useState('');

  async function jalankan(id, aksi, body) {
    setMemproses(id);
    setErrorAksi(null);
    setPesanAksi('');
    try {
      const { data } = await api(`/peminjaman/${id}/${aksi}`, { method: 'PATCH', body });
      setPesanAksi(PESAN_BERHASIL[aksi](id));
      await setelahBerhasil?.(data);
      return data;
    } catch (err) {
      setErrorAksi(err);
      return null;
    } finally {
      setMemproses(null);
    }
  }

  return {
    memproses,
    errorAksi,
    pesanAksi,
    hapusErrorAksi: () => setErrorAksi(null),
    setujui: (id) => jalankan(id, 'setujui'),
    tolak: (id, catatanLaboran) => jalankan(id, 'tolak', { catatanLaboran }),
    kembalikan: (id) => jalankan(id, 'kembalikan'),
    batal: (id) => jalankan(id, 'batal'),
  };
}
