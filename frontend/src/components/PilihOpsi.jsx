// Dropdown seragam untuk seluruh aplikasi (pengganti <select> bawaan browser).
// - Tombol pemicu memakai id yang sama dengan <label htmlFor>, jadi klik label membuka dropdown.
// - Nama aksesibel tombol = teks label + nilai terpilih (aria-labelledby).
// - Keyboard: ↑/↓ membuka & berpindah, Home/End, Enter/Spasi memilih, Esc menutup,
//   mengetik huruf melompat ke pilihan yang diawali huruf itu (jika tanpa kotak cari).
// - Prop tampilNilai(opsi) dan tampilOpsi(opsi) untuk tampilan khusus (dipakai PilihAlat untuk gambar).
import { useEffect, useRef, useState } from 'react';
import Ikon from './Ikon.jsx';
import { panelKeAtas } from '../services/posisiPanel.js';
import { kelas } from '../services/kelas.js';

const sama = (a, b) => String(a ?? '') === String(b ?? '');

// opsi: [{ nilai, label, keterangan?, kataKunci? }]
export default function PilihOpsi({
  id,
  nilai,
  onUbah,
  opsi,
  placeholder = 'Pilih salah satu',
  invalid = false,
  besar = false, // pemicu dua baris (nama + keterangan)
  bisaCari = opsi.length > 8,
  labelCari = 'Cari pilihan',
  placeholderCari = 'Ketik untuk mencari…',
  pesanKosong = 'Tidak ada pilihan.',
  tampilNilai,
  tampilOpsi,
}) {
  const [terbuka, setTerbuka] = useState(false);
  const [keAtas, setKeAtas] = useState(false);
  const [kata, setKata] = useState('');
  // Opsi yang disorot. gulir = true jika daftar perlu digulir ke opsi itu (keyboard, bukan mouse)
  const [sorotan, setSorotan] = useState({ indeks: 0, gulir: false });

  const elWadah = useRef(null);
  const elPemicu = useRef(null);
  const elCari = useRef(null);
  const elDaftar = useRef(null);
  const ketikan = useRef({ teks: '', jeda: null });

  const idLabel = `${id}-label`; // dibuat oleh FieldForm
  const idDaftar = `${id}-daftar`;
  const idOpsi = (o) => `${id}-opsi-${opsi.indexOf(o)}`;

  const terpilih = opsi.find((o) => sama(o.nilai, nilai));
  const kataCari = kata.trim().toLowerCase();
  const tersaring = opsi.filter((o) =>
    [o.label, o.keterangan, o.kataKunci].some((t) => String(t ?? '').toLowerCase().includes(kataCari)),
  );
  const opsiAktif = tersaring[sorotan.indeks];
  const idAktif = opsiAktif && idOpsi(opsiAktif);

  // Panel baru dibuka: fokus ke kotak cari, atau ke daftar jika tanpa kotak cari
  useEffect(() => {
    if (terbuka) (elCari.current ?? elDaftar.current).focus();
  }, [terbuka]);

  useEffect(() => {
    if (terbuka && sorotan.gulir) {
      elDaftar.current.querySelector('.opsi-pilih.aktif')?.scrollIntoView({ block: 'nearest' });
    }
  }, [terbuka, sorotan]);

  function buka() {
    setKata('');
    setSorotan({ indeks: Math.max(0, opsi.indexOf(terpilih)), gulir: true });
    setKeAtas(panelKeAtas(elPemicu.current, bisaCari ? 380 : 300));
    setTerbuka(true);
  }

  function tutup() {
    setTerbuka(false);
    elPemicu.current.focus();
  }

  function pilih(o) {
    onUbah(o.nilai);
    tutup();
  }

  function keIndeks(i) {
    if (tersaring.length === 0) return;
    setSorotan({ indeks: Math.min(Math.max(i, 0), tersaring.length - 1), gulir: true });
  }

  function tombolPemicu(e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      buka();
    }
  }

  // Ketik huruf untuk melompat (hanya saat tanpa kotak cari)
  function lompatKeHuruf(huruf) {
    const k = ketikan.current;
    clearTimeout(k.jeda);
    k.jeda = setTimeout(() => (k.teks = ''), 600);
    k.teks += huruf.toLowerCase();
    const mulai = k.teks.length === 1 ? sorotan.indeks + 1 : sorotan.indeks;
    for (let n = 0; n < tersaring.length; n++) {
      const i = (mulai + n) % tersaring.length;
      if (tersaring[i].label.toLowerCase().startsWith(k.teks)) return keIndeks(i);
    }
  }

  function tombolDaftar(e) {
    const diKotakCari = e.target === elCari.current;
    if (e.key === 'ArrowDown') keIndeks(sorotan.indeks + 1);
    else if (e.key === 'ArrowUp') keIndeks(sorotan.indeks - 1);
    else if (e.key === 'Home' && !diKotakCari) keIndeks(0);
    else if (e.key === 'End' && !diKotakCari) keIndeks(tersaring.length - 1);
    else if (e.key === 'Enter' || (e.key === ' ' && !diKotakCari)) {
      if (opsiAktif) pilih(opsiAktif);
    } else if (e.key === 'Escape') tutup();
    else if (!diKotakCari && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) lompatKeHuruf(e.key);
    else return;
    e.preventDefault(); // Enter tidak mengirim form, panah tidak menggulir halaman
  }

  // Fokus keluar dari komponen (Tab atau klik di luar): tutup tanpa memindahkan fokus
  function saatFokusKeluar(e) {
    if (terbuka && !elWadah.current.contains(e.relatedTarget)) setTerbuka(false);
  }

  return (
    <div ref={elWadah} className={kelas('pilih', terbuka && 'terbuka', keAtas && 'ke-atas')} onBlur={saatFokusKeluar}>
      <button
        id={id}
        ref={elPemicu}
        type="button"
        className={kelas('pemicu-pilih', besar && 'besar')}
        aria-haspopup="listbox"
        aria-expanded={terbuka}
        aria-controls={terbuka ? idDaftar : undefined}
        aria-labelledby={`${idLabel} ${id}-nilai`}
        aria-invalid={invalid || undefined}
        onClick={() => (terbuka ? tutup() : buka())}
        onMouseDown={(e) => terbuka && e.preventDefault()}
        onKeyDown={tombolPemicu}
      >
        <span id={`${id}-nilai`} className="pemicu-isi">
          {!terpilih && <span className="pemicu-kosong">{placeholder}</span>}
          {terpilih && tampilNilai?.(terpilih)}
          {terpilih && !tampilNilai && (
            <span className="pemicu-teks">
              <span className="pemicu-utama">{terpilih.label}</span>
              {besar && terpilih.keterangan && <span className="pemicu-sub">{terpilih.keterangan}</span>}
            </span>
          )}
        </span>
        <Ikon nama="bawah" className="ikon-pemicu" ukuran={18} />
      </button>

      {terbuka && (
        <div className="panel-pilih">
          {bisaCari && (
            <div className="cari-pilih">
              <Ikon nama="cari" ukuran={18} />
              <input
                ref={elCari}
                value={kata}
                type="text"
                role="combobox"
                aria-label={labelCari}
                aria-autocomplete="list"
                aria-expanded="true"
                aria-controls={idDaftar}
                aria-activedescendant={idAktif}
                placeholder={placeholderCari}
                autoComplete="off"
                onChange={(e) => {
                  setKata(e.target.value);
                  setSorotan({ indeks: 0, gulir: false });
                }}
                onKeyDown={tombolDaftar}
              />
            </div>
          )}

          {/* mousedown dicegah supaya fokus tidak keluar komponen saat opsi diklik */}
          <ul
            id={idDaftar}
            ref={elDaftar}
            role="listbox"
            className="daftar-pilih"
            style={{ display: tersaring.length === 0 ? 'none' : undefined }}
            aria-labelledby={idLabel}
            tabIndex={bisaCari ? undefined : -1}
            aria-activedescendant={bisaCari ? undefined : idAktif}
            onMouseDown={(e) => e.preventDefault()}
            onKeyDown={tombolDaftar}
          >
            {tersaring.map((o, i) => {
              const dipilih = sama(o.nilai, nilai);
              return (
                <li
                  key={idOpsi(o)}
                  id={idOpsi(o)}
                  role="option"
                  className={kelas('opsi-pilih', i === sorotan.indeks && 'aktif', dipilih && 'dipilih')}
                  aria-selected={dipilih}
                  onClick={() => pilih(o)}
                  onMouseMove={() => i !== sorotan.indeks && setSorotan({ indeks: i, gulir: false })}
                >
                  {tampilOpsi ? (
                    tampilOpsi(o)
                  ) : (
                    <span className="opsi-teks">
                      <span className="opsi-nama">{o.label}</span>
                      {o.keterangan && <span className="opsi-meta">{o.keterangan}</span>}
                    </span>
                  )}
                  {dipilih && <Ikon nama="centang" className="ikon-centang" ukuran={18} tebal={2.4} />}
                </li>
              );
            })}
          </ul>
          {tersaring.length === 0 && (
            <p className="pilih-kosong" role="status">
              {kata.trim() ? `Tidak ada yang cocok dengan "${kata.trim()}".` : pesanKosong}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
