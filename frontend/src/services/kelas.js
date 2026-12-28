// Gabungkan nama class CSS dan buang yang tidak berlaku:
// kelas('kartu', habis && 'habis') -> 'kartu habis' atau 'kartu'
export const kelas = (...nama) => nama.filter(Boolean).join(' ');
