import { useEffect, useRef, useState } from 'react';

const JEDA = 350; // milidetik

// Kotak pencarian yang baru bekerja setelah pengguna berhenti mengetik,
// supaya API tidak dipanggil untuk setiap huruf.
export function useCariTunda(awal, saatBerhenti) {
  const [cari, setCari] = useState(awal ?? '');
  const jeda = useRef(null);

  useEffect(() => () => clearTimeout(jeda.current), []); // pindah halaman: batalkan yang tertunda

  function ubahCari(teks) {
    setCari(teks);
    clearTimeout(jeda.current);
    jeda.current = setTimeout(() => saatBerhenti(teks.trim() || undefined), JEDA);
  }

  function kosongkanCari() {
    setCari('');
    clearTimeout(jeda.current);
  }

  return { cari, ubahCari, kosongkanCari };
}
