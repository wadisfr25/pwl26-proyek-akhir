import { useCallback, useEffect, useRef, useState } from 'react';

// Pola 4 keadaan data (Materi 12): memuat, error, kosong, data.
// - pemuat() mengembalikan respons API { data, meta? }.
// - Data dimuat saat komponen tampil dan dimuat ulang setiap `kunci` berubah (mis. query URL).
// - muat() memuat ulang secara manual, setData() mengganti data tanpa memanggil API.
export function useMuat(pemuat, kunci = '') {
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState(null);
  const urutan = useRef(0);

  // muat() selalu memakai pemuat dari render terakhir (dengan filter terbaru)
  const pemuatTerbaru = useRef(pemuat);
  useEffect(() => {
    pemuatTerbaru.current = pemuat;
  });

  const muat = useCallback(async () => {
    const ke = ++urutan.current;
    setMemuat(true);
    setError(null);
    try {
      const hasil = await pemuatTerbaru.current();
      if (ke !== urutan.current) return; // ada permintaan yang lebih baru, abaikan yang lama
      setData(hasil?.data ?? null);
      setMeta(hasil?.meta ?? null);
    } catch (err) {
      if (ke === urutan.current) setError(err);
    } finally {
      if (ke === urutan.current) setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muat();
    return () => {
      urutan.current++; // komponen ditutup atau kunci berganti: jawaban yang terlambat diabaikan
    };
  }, [kunci, muat]);

  return { data, meta, memuat, error, muat, setData };
}
