import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { auth } from '../services/auth.js';
import { errorPerField } from '../services/api.js';
import FieldForm from '../components/FieldForm.jsx';
import TataAuth from '../components/TataAuth.jsx';
import Ikon from '../components/Ikon.jsx';

function validasi(form) {
  const salah = {};
  const nama = form.nama.trim();
  const nim = form.nim.trim();
  const email = form.email.trim();

  if (nama.length < 3) salah.nama = 'Nama minimal 3 karakter.';
  else if (nama.length > 100) salah.nama = 'Nama maksimal 100 karakter.';
  if (!/^[0-9]{5,20}$/.test(nim)) salah.nim = 'NIM berisi 5–20 angka.';
  if (!email) salah.email = 'Email wajib diisi.';
  else if (!/^\S+@\S+\.\S+$/.test(email)) salah.email = 'Format email tidak valid.';
  if (form.password.length < 8) salah.password = 'Password minimal 8 karakter.';
  else if (form.password.length > 72) salah.password = 'Password maksimal 72 karakter.';
  if (form.konfirmasi !== form.password) salah.konfirmasi = 'Konfirmasi password tidak sama.';

  return salah;
}

export default function DaftarPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({ nama: '', nim: '', email: '', password: '', konfirmasi: '' });
  const [errors, setErrors] = useState({});
  const [errorUmum, setErrorUmum] = useState('');
  const [mengirim, setMengirim] = useState(false);

  // Atribut yang sama untuk setiap input: id, nilai, perubahan, dan penanda salah
  const isian = (nama) => ({
    id: nama,
    value: form[nama],
    onChange: (e) => setForm({ ...form, [nama]: e.target.value }),
    'aria-invalid': Boolean(errors[nama]),
  });

  async function kirim(e) {
    e.preventDefault();
    setErrorUmum('');
    const salah = validasi(form);
    setErrors(salah);
    if (Object.keys(salah).length > 0) return;

    setMengirim(true);
    try {
      await auth.daftar({
        nama: form.nama.trim(),
        nim: form.nim.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/login?terdaftar=1');
    } catch (err) {
      setErrors(errorPerField(err)); // 422 per field, 409 email/NIM sudah dipakai
      setErrorUmum(err.message);
    } finally {
      setMengirim(false);
    }
  }

  return (
    <TataAuth>
      <div className="kepala-auth">
        <span className="ikon-judul">
          <Ikon nama="profil" ukuran={24} />
        </span>
        <h1>Daftar akun mahasiswa</h1>
        <p className="teks-lemah">Akun laboran dibuat oleh pengelola, tidak lewat halaman ini.</p>
      </div>

      {errorUmum && (
        <p className="pesan pesan-gagal" role="alert">
          {errorUmum}
        </p>
      )}

      <form className="form" noValidate onSubmit={kirim}>
        <FieldForm id="nama" label="Nama lengkap" error={errors.nama}>
          <span className="input-ikon">
            <Ikon nama="profil" ukuran={18} />
            <input {...isian('nama')} autoComplete="name" maxLength={100} />
          </span>
        </FieldForm>
        <FieldForm id="nim" label="NIM" error={errors.nim}>
          <span className="input-ikon">
            <Ikon nama="kartuId" ukuran={18} />
            <input {...isian('nim')} inputMode="numeric" maxLength={20} />
          </span>
        </FieldForm>
        <FieldForm id="email" label="Email" error={errors.email}>
          <span className="input-ikon">
            <Ikon nama="surat" ukuran={18} />
            <input {...isian('email')} type="email" autoComplete="email" />
          </span>
        </FieldForm>
        <div className="dua-field">
          <FieldForm id="password" label="Password" error={errors.password} bantuan="Minimal 8 karakter.">
            <span className="input-ikon">
              <Ikon nama="gembok" ukuran={18} />
              <input {...isian('password')} type="password" autoComplete="new-password" />
            </span>
          </FieldForm>
          <FieldForm id="konfirmasi" label="Ulangi password" error={errors.konfirmasi}>
            <span className="input-ikon">
              <Ikon nama="gembok" ukuran={18} />
              <input {...isian('konfirmasi')} type="password" autoComplete="new-password" />
            </span>
          </FieldForm>
        </div>
        <button type="submit" className="tombol tombol-besar" disabled={mengirim}>
          <Ikon nama="centang" ukuran={18} />
          {mengirim ? 'Mendaftarkan…' : 'Daftar'}
        </button>
      </form>

      <p className="kaki-auth">
        Sudah punya akun? <Link to="/login">Masuk</Link>
      </p>
    </TataAuth>
  );
}
