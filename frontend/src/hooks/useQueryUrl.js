import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';

// { status: 'MENUNGGU', cari: undefined } -> '?status=MENUNGGU' (nilai kosong dibuang)
export function teksQuery(objek) {
  const isi = Object.entries(objek).filter(([, v]) => v !== undefined && v !== '');
  return isi.length ? `?${new URLSearchParams(isi)}` : '';
}

const bacaQuery = (search) => Object.fromEntries(new URLSearchParams(search));

// Filter, pencarian, dan nomor halaman disimpan di URL (?cari=&halaman=2)
// supaya bisa dibagikan dan tidak hilang saat halaman di-refresh.
export function useQueryUrl() {
  const { search } = useLocation();
  const navigate = useNavigate();

  // Pencarian mengubah URL setelah jeda, jadi query harus dibaca dari nilai terbaru
  const searchTerbaru = useRef(search);
  useEffect(() => {
    searchTerbaru.current = search;
  }, [search]);

  // Ganti seluruh query tanpa menambah riwayat Back dan tanpa menggulir ke atas.
  // flushSync: tampilan langsung diperbarui, supaya kotak centang dan dropdown filter tidak berkedip
  function gantiQuery(baru) {
    navigate({ search: teksQuery(baru) }, { replace: true, preventScrollReset: true, flushSync: true });
  }

  // Ubah sebagian query; filter berubah berarti kembali ke halaman 1
  function ubahQuery(perubahan) {
    gantiQuery({ ...bacaQuery(searchTerbaru.current), halaman: undefined, ...perubahan });
  }

  return { query: bacaQuery(search), search, ubahQuery, gantiQuery };
}
