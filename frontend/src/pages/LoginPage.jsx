import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { auth, halamanAwal } from '../services/auth.js';
import { errorPerField } from '../services/api.js';
import { useQueryUrl } from '../hooks/useQueryUrl.js';
import FieldForm from '../components/FieldForm.jsx';
import TataAuth from '../components/TataAuth.jsx';
import Ikon from '../components/Ikon.jsx';

// Hanya arahkan kembali ke path di dalam aplikasi ini. Browser membaca "//situs.lain" dan
// "/\situs.lain" sebagai alamat situs lain, jadi keduanya ditolak.
function pathAman(dari) {
  if (!/^\/(?![/\\])/.test(dari ?? '')) return null;
  const url = new URL(dari, window.location.origin);
  if (url.origin !== window.location.origin || url.pathname.startsWith('//')) return null;
  return url.pathname + url.search;
}

function pesanInfo(query) {
  if (query.terdaftar) return 'Akun berhasil dibuat. Silakan masuk.';
  if (query.sesi === 'habis') return 'Sesi Anda berakhir. Silakan masuk kembali.';
  return '';
}

function validasi({ email, password }) {
  const salah = {};
  if (!email.trim()) salah.email = 'Email wajib diisi.';
  else if (!/^\S+@\S+\.\S+$/.test(email.trim())) salah.email = 'Format email tidak valid.';
  if (!password) salah.password = 'Password wajib diisi.';
  return salah;
}

export default function LoginPage() {
  const { query } = useQueryUrl();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [errorUmum, setErrorUmum] = useState('');
  const [mengirim, setMengirim] = useState(false);
  const [lihatSandi, setLihatSandi] = useState(false);

  const info = pesanInfo(query);

  async function kirim(e) {
    e.preventDefault();
    setErrorUmum('');
    const salah = validasi(form);
    setErrors(salah);
    if (Object.keys(salah).length > 0) return;

    setMengirim(true);
    try {
      const user = await auth.masuk(form.email.trim(), form.password);
      navigate(pathAman(query.dari) ?? halamanAwal(user), { replace: true });
    } catch (err) {
      setErrors(errorPerField(err));
      setErrorUmum(err.message);
    } finally {
      setMengirim(false);
    }
  }

  return (
    <TataAuth>
      <div className="kepala-auth">
        <span className="ikon-judul">
          <Ikon nama="masuk" ukuran={24} />
        </span>
        <h1>Masuk ke SiPinjam</h1>
        <p className="teks-lemah">Gunakan akun kampus yang sudah terdaftar.</p>
      </div>

      {info && (
        <p className="pesan pesan-info" role="status">
          {info}
        </p>
      )}
      {errorUmum && (
        <p className="pesan pesan-gagal" role="alert">
          {errorUmum}
        </p>
      )}

      <form className="form" noValidate onSubmit={kirim}>
        <FieldForm id="email" label="Email" error={errors.email}>
          <span className="input-ikon">
            <Ikon nama="surat" ukuran={18} />
            <input
              id="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              type="email"
              autoComplete="email"
              placeholder="nama@kampus.ac.id"
              aria-invalid={Boolean(errors.email)}
            />
          </span>
        </FieldForm>
        <FieldForm id="password" label="Password" error={errors.password}>
          <span className="input-ikon">
            <Ikon nama="gembok" ukuran={18} />
            <input
              id="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              type={lihatSandi ? 'text' : 'password'}
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
            />
            <button
              type="button"
              className="tombol-ikon tombol-intip"
              aria-pressed={lihatSandi}
              aria-label="Tampilkan kata sandi"
              onClick={() => setLihatSandi(!lihatSandi)}
            >
              <Ikon nama="mata" ukuran={18} />
            </button>
          </span>
        </FieldForm>
        <button type="submit" className="tombol tombol-besar" disabled={mengirim}>
          <Ikon nama="masuk" ukuran={18} />
          {mengirim ? 'Memproses…' : 'Masuk'}
        </button>
      </form>

      <p className="kaki-auth">
        Belum punya akun mahasiswa? <Link to="/daftar">Daftar di sini</Link>
      </p>
    </TataAuth>
  );
}
