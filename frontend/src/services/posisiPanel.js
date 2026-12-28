// Panel dropdown/kalender dibuka ke atas jika ruang di bawah pemicu tidak cukup
// dan ruang di atasnya lebih lega.
export function panelKeAtas(elPemicu, tinggiPanel = 320) {
  if (!elPemicu) return false;
  const kotak = elPemicu.getBoundingClientRect();
  const ruangBawah = window.innerHeight - kotak.bottom;
  return ruangBawah < tinggiPanel && kotak.top > ruangBawah;
}
