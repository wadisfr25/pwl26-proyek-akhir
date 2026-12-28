// Gambar alat dibaca dari folder src/assets/gambar saat build (lihat README di folder itu).
// 1. Foto khusus: assets/gambar/alat/<KODE>.jpg (atau png/webp/avif), mis. MIK-001.jpg
// 2. Jika belum ada foto: ilustrasi kategori, mis. kategori "Alat Ukur" -> kategori/alat-ukur.svg
// 3. Kategori tanpa ilustrasi: kategori/umum.svg
const fotoMentah = import.meta.glob('../assets/gambar/alat/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}', {
  eager: true,
  import: 'default',
});
const ilustrasiMentah = import.meta.glob('../assets/gambar/kategori/*.svg', { eager: true, import: 'default' });

const namaFile = (path) => path.split('/').pop().replace(/\.[^.]+$/, '');

const FOTO = new Map(Object.entries(fotoMentah).map(([path, url]) => [namaFile(path).toUpperCase(), url]));
const ILUSTRASI = new Map(Object.entries(ilustrasiMentah).map(([path, url]) => [namaFile(path), url]));

// "Alat Ukur" -> "alat-ukur"
export function slug(teks) {
  return String(teks ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function ilustrasiKategori(namaKategori) {
  return ILUSTRASI.get(slug(namaKategori)) ?? ILUSTRASI.get('umum');
}

export function fotoAlat(kode) {
  return (kode && FOTO.get(String(kode).trim().toUpperCase())) || null;
}

// { src, foto }: foto = true jika memakai foto khusus alat, false jika ilustrasi kategori
export function gambarAlat(kode, namaKategori) {
  const foto = fotoAlat(kode);
  return foto ? { src: foto, foto: true } : { src: ilustrasiKategori(namaKategori), foto: false };
}
