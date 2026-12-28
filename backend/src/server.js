import app from './app.js';

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET belum diatur. Lihat backend/.env.example.');
  process.exit(1);
}

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`SiPinjam API berjalan di http://localhost:${PORT}`);
});
