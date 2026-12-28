import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma.js';
import HttpError from '../utils/HttpError.js';

const PUTARAN_BCRYPT = 10;

// Dipakai saat email tidak terdaftar, supaya lama respons login tetap sama
// dan penyerang tidak bisa menebak email mana yang terdaftar.
const HASH_PENGGANTI = bcrypt.hashSync('pengganti-tidak-dipakai', PUTARAN_BCRYPT);

// Kolom user yang aman dikirim ke klien (tanpa password)
export const kolomUserPublik = {
  id: true,
  nama: true,
  email: true,
  nim: true,
  role: true,
  createdAt: true,
};

function buatToken(user) {
  return jwt.sign({ role: user.role, nama: user.nama }, process.env.JWT_SECRET, {
    subject: String(user.id),
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

// POST /auth/register — role selalu mahasiswa
export async function register(req, res) {
  const { nama, email, nim, password } = req.body;

  const bentrok = await prisma.user.findFirst({
    where: { OR: [{ email }, { nim }] },
    select: { email: true },
  });
  if (bentrok) {
    const field = bentrok.email === email ? 'email' : 'nim';
    const pesan = field === 'email' ? 'Email sudah terdaftar' : 'NIM sudah terdaftar';
    throw new HttpError(409, 'DATA_GANDA', pesan, [{ field, pesan }]);
  }

  const user = await prisma.user.create({
    data: {
      nama,
      email,
      nim,
      password: await bcrypt.hash(password, PUTARAN_BCRYPT),
      role: 'mahasiswa',
    },
    select: kolomUserPublik,
  });

  res.status(201).json({ data: user });
}

// POST /auth/login
export async function login(req, res) {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({ where: { email } });
  const cocok = await bcrypt.compare(password, user?.password ?? HASH_PENGGANTI);
  if (!user || !cocok) {
    throw new HttpError(401, 'LOGIN_GAGAL', 'Email atau password salah');
  }

  const { id, nama, nim, role, createdAt } = user;
  res.json({
    data: {
      token: buatToken(user),
      user: { id, nama, email: user.email, nim, role, createdAt },
    },
  });
}

// GET /auth/saya
export async function saya(req, res) {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: kolomUserPublik,
  });
  if (!user) {
    throw new HttpError(401, 'TOKEN_TIDAK_VALID', 'Akun tidak ditemukan, silakan login ulang');
  }
  res.json({ data: user });
}
