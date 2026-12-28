import Joi from 'joi';

// Pesan error Joi dalam bahasa Indonesia. {{#label}} diisi dari .label(...)
const PESAN = {
  'any.required': '{{#label}} wajib diisi',
  'any.only': '{{#label}} harus salah satu dari: {{#valids}}',
  'string.base': '{{#label}} harus berupa teks',
  'string.empty': '{{#label}} wajib diisi',
  'string.min': '{{#label}} minimal {{#limit}} karakter',
  'string.max': '{{#label}} maksimal {{#limit}} karakter',
  'string.email': '{{#label}} harus berupa alamat email yang valid',
  'string.pattern.base': '{{#label}} formatnya tidak valid',
  'number.base': '{{#label}} harus berupa angka',
  'number.integer': '{{#label}} harus bilangan bulat',
  'number.min': '{{#label}} minimal {{#limit}}',
  'number.max': '{{#label}} maksimal {{#limit}}',
  'number.positive': '{{#label}} harus lebih dari 0',
  'number.unsafe': '{{#label}} terlalu besar',
  'date.base': '{{#label}} harus berupa tanggal yang valid',
  'date.format': '{{#label}} harus berformat tanggal YYYY-MM-DD',
  'date.min': '{{#label}} terlalu awal',
  'array.base': '{{#label}} harus berupa daftar',
  'array.min': '{{#label}} minimal berisi {{#limit}} item',
  'array.max': '{{#label}} maksimal berisi {{#limit}} item',
  'array.unique': '{{#label}} tidak boleh berisi data yang sama dua kali',
  'object.base': '{{#label}} harus berupa objek',
};

// Dipakai middleware validasi(...) dan tes.
// stripUnknown: field yang tidak dikenal (mis. role, status) dibuang diam-diam.
export const OPSI_VALIDASI = {
  abortEarly: false,
  stripUnknown: true,
  messages: PESAN,
  errors: { wrap: { label: false } },
};

const teks = (min, max) => Joi.string().trim().min(min).max(max);
const email = () => Joi.string().trim().lowercase().email({ tlds: { allow: false } });
const idPositif = () => Joi.number().integer().positive();

// ---------- Auth ----------

export const register = Joi.object({
  nama: teks(3, 100).required().label('Nama'),
  email: email().max(100).required().label('Email'),
  nim: Joi.string()
    .trim()
    .pattern(/^[0-9]+$/)
    .min(5)
    .max(20)
    .required()
    .label('NIM')
    .messages({ 'string.pattern.base': 'NIM hanya boleh berisi angka' }),
  // bcrypt hanya membaca 72 byte pertama
  password: Joi.string().min(8).max(72).required().label('Password'),
});

export const login = Joi.object({
  email: email().required().label('Email'),
  password: Joi.string().max(200).required().label('Password'),
});

// ---------- Data master ----------

export const KONDISI_ALAT = ['baik', 'rusak ringan', 'rusak berat'];

export const simpanAlat = Joi.object({
  kode: Joi.string()
    .trim()
    .pattern(/^[A-Za-z0-9-]+$/)
    .min(3)
    .max(20)
    .required()
    .label('Kode')
    .messages({ 'string.pattern.base': 'Kode hanya boleh berisi huruf, angka, dan tanda minus' }),
  nama: teks(3, 100).required().label('Nama'),
  deskripsi: Joi.string().trim().max(2000).allow('', null).label('Deskripsi'),
  stokTotal: Joi.number().integer().min(0).max(10_000).required().label('Stok total'),
  kondisi: Joi.string()
    .valid(...KONDISI_ALAT)
    .default('baik')
    .label('Kondisi'),
  kategoriId: idPositif().required().label('Kategori'),
  laboratoriumId: idPositif().required().label('Laboratorium'),
});

export const simpanKategori = Joi.object({
  nama: teks(2, 50).required().label('Nama kategori'),
});

export const simpanLaboratorium = Joi.object({
  nama: teks(3, 100).required().label('Nama laboratorium'),
  lokasi: teks(3, 150).required().label('Lokasi'),
});

// ---------- Peminjaman ----------

export const buatPeminjaman = Joi.object({
  keperluan: teks(10, 255)
    .required()
    .label('Keperluan')
    .messages({ 'string.min': 'Jelaskan keperluan minimal 10 karakter.' }),
  tanggalPinjam: Joi.date().iso().required().label('Tanggal pinjam'),
  tanggalRencanaKembali: Joi.date()
    .iso()
    .min(Joi.ref('tanggalPinjam'))
    .required()
    .label('Tanggal kembali')
    .messages({ 'date.min': 'Tanggal kembali tidak boleh sebelum tanggal pinjam.' }),
  items: Joi.array()
    .items(
      Joi.object({
        alatId: idPositif().required().label('Alat'),
        jumlah: Joi.number().integer().min(1).max(10).required().label('Jumlah'),
      }),
    )
    .min(1)
    .max(10)
    .unique('alatId')
    .required()
    .label('Daftar alat')
    .messages({
      'array.min': 'Pilih minimal satu alat.',
      'array.unique': 'Alat yang sama tidak boleh dipilih dua kali.',
    }),
});

export const tolakPeminjaman = Joi.object({
  catatanLaboran: teks(5, 255).required().label('Catatan laboran'),
});
