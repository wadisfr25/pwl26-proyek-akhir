// Helper api() berbasis fetch: menambah VITE_API_URL, token Bearer, dan
// mengubah respons error { error: { kode, pesan, detail } } menjadi ApiError.

const BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

export const KUNCI_TOKEN = 'sipinjam_token';

export class ApiError extends Error {
  constructor(status, kode, pesan, detail) {
    super(pesan);
    this.name = 'ApiError';
    this.status = status; // 0 = tidak bisa terhubung ke server
    this.kode = kode;
    this.detail = detail;
  }
}

let penanganTidakSah = null;

// Didaftarkan sekali di main.jsx: apa yang dilakukan saat API menjawab 401
export function saatTidakSah(fungsi) {
  penanganTidakSah = fungsi;
}

export async function api(path, { method = 'GET', body, query } = {}) {
  const url = new URL(BASE_URL + path, window.location.origin);
  for (const [kunci, nilai] of Object.entries(query ?? {})) {
    if (nilai !== undefined && nilai !== null && nilai !== '') url.searchParams.set(kunci, nilai);
  }

  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = localStorage.getItem(KUNCI_TOKEN);
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'JARINGAN', 'Tidak dapat terhubung ke server');
  }

  if (res.status === 204) return null;
  const isi = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && token) penanganTidakSah?.();
    throw new ApiError(
      res.status,
      isi?.error?.kode ?? 'GAGAL',
      isi?.error?.pesan ?? `Permintaan gagal (${res.status})`,
      isi?.error?.detail,
    );
  }
  return isi;
}

// Ubah detail error 422/409 menjadi { namaField: pesan } untuk ditampilkan di bawah field
export function errorPerField(err) {
  const hasil = {};
  for (const d of err?.detail ?? []) {
    if (d.field && !hasil[d.field]) hasil[d.field] = d.pesan;
  }
  return hasil;
}
