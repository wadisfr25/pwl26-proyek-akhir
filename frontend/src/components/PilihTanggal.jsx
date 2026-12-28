// Kalender pemilih tanggal berbahasa Indonesia (minggu mulai Senin).
// Nilainya berupa teks 'YYYY-MM-DD', sama dengan yang dikirim ke API.
// Keyboard: panah = geser hari/minggu, PageUp/PageDown = geser bulan (Shift = tahun),
// Home/End = awal/akhir minggu, Enter/Spasi = pilih, Esc = tutup.
import { useEffect, useRef, useState } from 'react';
import { hariIni, geserHari, selisihHari, formatTanggalPanjang } from '../services/format.js';
import { panelKeAtas } from '../services/posisiPanel.js';
import { kelas } from '../services/kelas.js';
import Ikon from './Ikon.jsx';

const NAMA_HARI = [
  ['Sen', 'Senin'],
  ['Sel', 'Selasa'],
  ['Rab', 'Rabu'],
  ['Kam', 'Kamis'],
  ['Jum', 'Jumat'],
  ['Sab', 'Sabtu'],
  ['Min', 'Minggu'],
];
const fmtBulan = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });

const keDate = (t) => new Date(`${t}T00:00:00Z`);
const hariKe = (t) => (keDate(t).getUTCDay() + 6) % 7; // 0 = Senin … 6 = Minggu

// Geser n bulan; tanggal 31 menjadi tanggal terakhir bulan tujuan
function geserBulan(t, n) {
  const [y, m, d] = t.split('-').map(Number);
  const hariTerakhir = new Date(Date.UTC(y, m + n, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, hariTerakhir))).toISOString().slice(0, 10);
}

function teksRelatif(tanggal) {
  const n = selisihHari(hariIni(), tanggal);
  if (n === 0) return 'Hari ini';
  if (n === 1) return 'Besok';
  if (n === 2) return 'Lusa';
  return n > 0 ? `${n} hari lagi` : `${-n} hari yang lalu`;
}

// Tanggal satu bulan dibagi per minggu; null = kotak kosong sebelum tanggal 1 / setelah akhir bulan
function susunMinggu(awalBulan, akhirBulan) {
  const sel = Array(hariKe(awalBulan)).fill(null);
  for (let t = awalBulan; t <= akhirBulan; t = geserHari(t, 1)) sel.push(t);
  while (sel.length % 7) sel.push(null);
  const minggu = [];
  for (let i = 0; i < sel.length; i += 7) minggu.push(sel.slice(i, i + 7));
  return minggu;
}

export default function PilihTanggal({
  id,
  nilai,
  onUbah,
  min = '',
  max = '',
  rentang = [], // [awal, akhir] yang disorot, mis. masa pinjam
  judul = 'Pilih tanggal',
  invalid = false,
}) {
  const [terbuka, setTerbuka] = useState(false);
  const [keAtas, setKeAtas] = useState(false);
  // Tanggal yang disorot di kalender. pindahFokus = true jika fokus keyboard ikut pindah ke sana
  const [sorotan, setSorotan] = useState({ tanggal: '', pindahFokus: false });

  const elWadah = useRef(null);
  const elPemicu = useRef(null);
  const elPanel = useRef(null);

  const bolehDipilih = (t) => (!min || t >= min) && (!max || t <= max);
  function batasi(t) {
    if (min && t < min) return min;
    if (max && t > max) return max;
    return t;
  }

  useEffect(() => {
    if (terbuka && sorotan.pindahFokus) {
      elPanel.current.querySelector(`[data-tgl="${sorotan.tanggal}"]`)?.focus();
    }
  }, [terbuka, sorotan]);

  function buka() {
    setSorotan({ tanggal: batasi(nilai || hariIni()), pindahFokus: true });
    setKeAtas(panelKeAtas(elPemicu.current, 400));
    setTerbuka(true);
  }

  function tutup() {
    setTerbuka(false);
    elPemicu.current.focus();
  }

  function pilih(t) {
    if (!bolehDipilih(t)) return;
    onUbah(t);
    tutup();
  }

  function saatFokusKeluar(e) {
    if (terbuka && !elWadah.current.contains(e.relatedTarget)) setTerbuka(false);
  }

  // Klik di area kosong panel tidak boleh memindahkan fokus keluar (panel akan tertutup)
  function cegahFokusHilang(e) {
    if (!e.target.closest('button')) e.preventDefault();
  }

  function tombolPanel(e) {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    tutup();
  }

  function tombolKalender(e) {
    const t = sorotan.tanggal;
    const langkah = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    let baru;
    if (e.key in langkah) baru = geserHari(t, langkah[e.key]);
    else if (e.key === 'Home') baru = geserHari(t, -hariKe(t));
    else if (e.key === 'End') baru = geserHari(t, 6 - hariKe(t));
    else if (e.key === 'PageUp') baru = geserBulan(t, e.shiftKey ? -12 : -1);
    else if (e.key === 'PageDown') baru = geserBulan(t, e.shiftKey ? 12 : 1);
    else return;
    e.preventDefault();
    setSorotan({ tanggal: batasi(baru), pindahFokus: true });
  }

  function isiPanel() {
    const hari = hariIni();
    const bulanTampil = sorotan.tanggal.slice(0, 7); // 'YYYY-MM'
    const awalBulan = `${bulanTampil}-01`;
    const akhirBulan = geserHari(geserBulan(awalBulan, 1), -1);
    const sebelumMati = Boolean(min) && awalBulan <= min;
    const sesudahMati = Boolean(max) && akhirBulan >= max;
    const [awal, akhir] = rentang[0] && rentang[1] && rentang[0] <= rentang[1] ? rentang : [];

    // Tombol bulan sebelumnya/berikutnya: fokus tetap di tombol itu
    function pindahBulan(n) {
      if ((n < 0 && sebelumMati) || (n > 0 && sesudahMati)) return;
      setSorotan({ tanggal: batasi(geserBulan(sorotan.tanggal, n)), pindahFokus: false });
    }

    function labelHari(t) {
      const teks = [formatTanggalPanjang(t)];
      if (t === hari) teks.push('hari ini');
      if (t === awal && awal !== akhir) teks.push('awal pinjam');
      if (t === akhir && awal !== akhir) teks.push('akhir pinjam');
      if (!bolehDipilih(t)) teks.push('tidak bisa dipilih');
      return teks.join(', ');
    }

    return (
      <>
        <div className="kepala-kalender">
          <button
            type="button"
            className="nav-kalender"
            aria-label="Bulan sebelumnya"
            aria-disabled={sebelumMati || undefined}
            onClick={() => pindahBulan(-1)}
          >
            <Ikon nama="kiri" ukuran={18} />
          </button>
          <p id={`${id}-bulan`} className="judul-bulan" aria-live="polite">
            {fmtBulan.format(keDate(awalBulan))}
          </p>
          <button
            type="button"
            className="nav-kalender"
            aria-label="Bulan berikutnya"
            aria-disabled={sesudahMati || undefined}
            onClick={() => pindahBulan(1)}
          >
            <Ikon nama="kanan" ukuran={18} />
          </button>
        </div>

        <table className="kalender" role="grid" aria-labelledby={`${id}-bulan`} onKeyDown={tombolKalender}>
          <thead>
            <tr>
              {NAMA_HARI.map(([singkat, lengkap]) => (
                <th key={singkat} scope="col" abbr={lengkap}>
                  {singkat}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {susunMinggu(awalBulan, akhirBulan).map((minggu, w) => (
              <tr key={`${bulanTampil}-${w}`}>
                {minggu.map((t, i) =>
                  t === null ? (
                    <td key={i} role="gridcell"></td>
                  ) : (
                    <td
                      key={i}
                      role="gridcell"
                      aria-selected={t === nilai}
                      className={kelas(
                        t >= awal && t <= akhir && 'rentang',
                        t === awal && 'rentang-awal',
                        t === akhir && 'rentang-akhir',
                        i === 6 && 'minggu',
                      )}
                    >
                      <button
                        type="button"
                        className={kelas(
                          'hari',
                          t === nilai && 'dipilih',
                          t === hari && 'hari-ini',
                          (t === awal || t === akhir) && 'ujung',
                        )}
                        data-tgl={t}
                        tabIndex={t === sorotan.tanggal ? 0 : -1}
                        aria-label={labelHari(t)}
                        aria-disabled={!bolehDipilih(t) || undefined}
                        aria-current={t === hari ? 'date' : undefined}
                        onClick={() => pilih(t)}
                      >
                        {Number(t.slice(8))}
                      </button>
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>

        <div className="kaki-kalender">
          <button
            type="button"
            className="tombol-teks"
            aria-disabled={!bolehDipilih(hari) || undefined}
            onClick={() => pilih(hari)}
          >
            Hari ini
          </button>
          <button type="button" className="tombol tombol-sekunder tombol-kecil" onClick={tutup}>
            Tutup
          </button>
        </div>
      </>
    );
  }

  return (
    <div
      ref={elWadah}
      className={kelas('pilih pilih-tanggal', terbuka && 'terbuka', keAtas && 'ke-atas')}
      onBlur={saatFokusKeluar}
    >
      <button
        id={id}
        ref={elPemicu}
        type="button"
        className="pemicu-pilih besar"
        aria-haspopup="dialog"
        aria-expanded={terbuka}
        aria-labelledby={`${id}-label ${id}-nilai`}
        aria-invalid={invalid || undefined}
        onClick={() => (terbuka ? tutup() : buka())}
        onMouseDown={(e) => terbuka && e.preventDefault()}
      >
        <span className="ikon-kalender">
          <Ikon nama="kalender" ukuran={18} />
        </span>
        <span id={`${id}-nilai`} className="pemicu-isi">
          {nilai ? (
            <span className="pemicu-teks">
              <span className="pemicu-utama">{formatTanggalPanjang(nilai)}</span>
              <span className="pemicu-sub">{teksRelatif(nilai)}</span>
            </span>
          ) : (
            <span className="pemicu-kosong">Pilih tanggal</span>
          )}
        </span>
        <Ikon nama="bawah" className="ikon-pemicu" ukuran={18} />
      </button>

      {terbuka && (
        <div
          ref={elPanel}
          className="panel-pilih panel-kalender"
          role="dialog"
          aria-label={judul}
          onKeyDown={tombolPanel}
          onMouseDown={cegahFokusHilang}
        >
          {isiPanel()}
        </div>
      )}
    </div>
  );
}
