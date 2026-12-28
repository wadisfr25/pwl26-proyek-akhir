// State login bersama: token dan data user disimpan di localStorage
// supaya tetap login setelah halaman di-refresh.
import { useSyncExternalStore } from 'react';
import { api, KUNCI_TOKEN } from './api.js';

const KUNCI_USER = 'sipinjam_user';

function bacaUserTersimpan() {
  try {
    return JSON.parse(localStorage.getItem(KUNCI_USER));
  } catch {
    return null;
  }
}

// Data login disimpan di luar komponen supaya bisa dibaca router (guard) dan api.js.
// Komponen membacanya lewat useAuth(), yang merender ulang saat sesi berubah.
const tokenTersimpan = localStorage.getItem(KUNCI_TOKEN);
let sesi = { token: tokenTersimpan, user: tokenTersimpan ? bacaUserTersimpan() : null };
const pelanggan = new Set();

function ubahSesi(baru) {
  sesi = baru;
  pelanggan.forEach((beriTahu) => beriTahu());
}

function berlangganan(beriTahu) {
  pelanggan.add(beriTahu);
  return () => pelanggan.delete(beriTahu);
}

function simpan(token, user) {
  localStorage.setItem(KUNCI_TOKEN, token);
  localStorage.setItem(KUNCI_USER, JSON.stringify(user));
  ubahSesi({ token, user });
}

async function masuk(email, password) {
  const { data } = await api('/auth/login', { method: 'POST', body: { email, password } });
  simpan(data.token, data.user);
  return data.user;
}

async function daftar(dataDaftar) {
  const { data } = await api('/auth/register', { method: 'POST', body: dataDaftar });
  return data;
}

function keluar() {
  localStorage.removeItem(KUNCI_TOKEN);
  localStorage.removeItem(KUNCI_USER);
  ubahSesi({ token: null, user: null });
}

// Tujuan setelah login: mahasiswa ke katalog, laboran ke pengajuan yang menunggu
export function halamanAwal(user = sesi.user) {
  return user?.role === 'laboran' ? '/peminjaman?status=MENUNGGU' : '/alat';
}

const cekLogin = ({ token, user }) => Boolean(token && user);

// Untuk kode di luar komponen (router, main.jsx) dan untuk aksi login/daftar/keluar
export const auth = {
  get user() {
    return sesi.user;
  },
  get sudahLogin() {
    return cekLogin(sesi);
  },
  masuk,
  daftar,
  keluar,
};

// Untuk komponen: const { user, isLaboran } = useAuth()
export function useAuth() {
  const terkini = useSyncExternalStore(berlangganan, () => sesi);
  return {
    user: terkini.user,
    sudahLogin: cekLogin(terkini),
    isLaboran: terkini.user?.role === 'laboran',
    isMahasiswa: terkini.user?.role === 'mahasiswa',
  };
}
