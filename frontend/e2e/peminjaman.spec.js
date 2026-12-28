// Alur demo: login mahasiswa -> ajukan 2 alat -> login laboran -> setujui (stok berkurang)
// -> catat pengembalian (stok kembali). Memakai akun dan alat dari prisma/seed.js.
import { test, expect } from '@playwright/test';

const MAHASISWA = { email: 'andi@sipinjam.test', password: 'mahasiswa123' };
const LABORAN = { email: 'laboran@sipinjam.test', password: 'laboran123' };
const ARDUINO = 6; // MIK-001
const BREADBOARD = 10; // MIK-005

async function masuk(page, akun) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(akun.email);
  await page.getByLabel('Password').fill(akun.password);
  await page.getByRole('button', { name: 'Masuk' }).click();
}

async function keluar(page) {
  await page.getByRole('button', { name: 'Keluar' }).click();
  await expect(page).toHaveURL(/\/login/);
}

// Dropdown alat khusus: tombol bernama "Alat ke-N …", daftar opsi ber-role option
const pemicuAlat = (page, baris) => page.getByRole('button', { name: new RegExp(`^Alat ke-${baris}\\b`) });

async function stokTersedia(page, idAlat) {
  await page.goto(`/alat/${idAlat}`);
  return Number(await page.getByTestId('stok-tersedia').textContent());
}

test('ajukan 2 alat → setujui (stok berkurang) → kembalikan (stok bertambah)', async ({ page }) => {
  // Mahasiswa mengajukan
  await masuk(page, MAHASISWA);
  await expect(page).toHaveURL(/\/alat$/);
  await expect(page.locator('.kartu-alat img').first()).toBeVisible(); // kartu katalog bergambar
  const awalArduino = await stokTersedia(page, ARDUINO);
  const awalBreadboard = await stokTersedia(page, BREADBOARD);

  await page.goto('/pinjam');
  // Baris 1: cari lewat kotak pencarian lalu Enter
  await pemicuAlat(page, 1).click();
  await page.getByRole('combobox', { name: 'Cari alat' }).fill('MIK-001');
  await page.keyboard.press('Enter');
  await expect(pemicuAlat(page, 1)).toHaveAccessibleName(/Arduino Uno R3/);
  await page.getByLabel('Jumlah alat ke-1').fill('2');
  // Baris 2: klik opsi di daftar
  await page.getByRole('button', { name: 'Tambah alat', exact: true }).click();
  await pemicuAlat(page, 2).click();
  await page.getByRole('option', { name: /Breadboard 830 Titik/ }).click();
  await expect(pemicuAlat(page, 2)).toHaveAccessibleName(/Breadboard 830 Titik/);
  await page.getByLabel('Keperluan').fill('Praktikum mikrokontroler modul sensor suhu');
  await page.getByRole('button', { name: 'Kirim pengajuan' }).click();

  await expect(page).toHaveURL(/\/peminjaman\/\d+/);
  await expect(page.getByText('Pengajuan berhasil dikirim')).toBeVisible();
  await expect(page.getByTestId('status-peminjaman')).toHaveText('Menunggu');
  const idPeminjaman = page.url().match(/peminjaman\/(\d+)/)[1];

  // Stok belum berkurang saat masih menunggu
  expect(await stokTersedia(page, ARDUINO)).toBe(awalArduino);
  await keluar(page);

  // Laboran menyetujui
  await masuk(page, LABORAN);
  await expect(page).toHaveURL(/\/peminjaman\?status=MENUNGGU/);
  await page.goto(`/peminjaman/${idPeminjaman}`);
  await page.getByRole('button', { name: 'Setujui' }).click();
  await expect(page.getByTestId('status-peminjaman')).toHaveText('Disetujui');

  expect(await stokTersedia(page, ARDUINO)).toBe(awalArduino - 2);
  expect(await stokTersedia(page, BREADBOARD)).toBe(awalBreadboard - 1);

  // Laboran mencatat pengembalian
  await page.goto(`/peminjaman/${idPeminjaman}`);
  await page.getByRole('button', { name: 'Catat pengembalian' }).click();
  await expect(page.getByTestId('status-peminjaman')).toHaveText('Dikembalikan');

  expect(await stokTersedia(page, ARDUINO)).toBe(awalArduino);
  expect(await stokTersedia(page, BREADBOARD)).toBe(awalBreadboard);
});

test('mahasiswa yang membuka /kelola/alat diarahkan ke halaman 403', async ({ page }) => {
  await masuk(page, MAHASISWA);
  await expect(page).toHaveURL(/\/alat$/);
  await page.goto('/kelola/alat');
  await expect(page).toHaveURL(/\/terlarang/);
  await expect(page.getByRole('heading', { name: 'Akses ditolak' })).toBeVisible();
});

test('form pengajuan menampilkan pesan per field saat input salah', async ({ page }) => {
  await masuk(page, MAHASISWA);
  await expect(page).toHaveURL(/\/alat$/);
  await page.goto('/pinjam');
  await expect(pemicuAlat(page, 1)).toBeVisible();
  await page.getByLabel('Keperluan').fill('pinjam');
  await page.getByRole('button', { name: 'Kirim pengajuan' }).click();

  await expect(page.getByText('Pilih minimal satu alat.')).toBeVisible();
  await expect(page.getByText('Jelaskan keperluan minimal 10 karakter.')).toBeVisible();
  await expect(page).toHaveURL(/\/pinjam/);
});

test('kalender tanggal kembali: pilihan cepat dan keyboard tidak melewati batas 14 hari', async ({ page }) => {
  await masuk(page, MAHASISWA);
  await expect(page).toHaveURL(/\/alat$/);
  await page.goto('/pinjam');

  const chip14 = page.getByRole('button', { name: '14 hari', exact: true });
  await chip14.click();
  await expect(chip14).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Lama pinjam: 14 hari')).toBeVisible();

  const pemicu = page.getByRole('button', { name: /^Tanggal rencana kembali/ });
  const kalender = page.getByRole('dialog', { name: 'Pilih tanggal rencana kembali' });

  // Tanggal terpilih langsung mendapat fokus; panah kanan tertahan di batas maksimal
  await pemicu.click();
  await expect(kalender).toBeVisible();
  await expect(kalender.locator('.hari.dipilih')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(kalender).toBeHidden();
  await expect(page.getByText('Lama pinjam: 14 hari')).toBeVisible();

  // Mundur dua hari lalu pilih
  await pemicu.click();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Lama pinjam: 12 hari')).toBeVisible();
  await expect(pemicu).toBeFocused();

  // Esc menutup tanpa mengubah tanggal
  await pemicu.click();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Escape');
  await expect(kalender).toBeHidden();
  await expect(page.getByText('Lama pinjam: 12 hari')).toBeVisible();
});

test('halaman yang butuh login mengarahkan tamu ke /login', async ({ page }) => {
  await page.goto('/peminjaman');
  await expect(page).toHaveURL(/\/login\?dari=/);
});
