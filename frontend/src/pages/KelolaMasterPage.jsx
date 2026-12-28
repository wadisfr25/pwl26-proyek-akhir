import { useQueryUrl } from '../hooks/useQueryUrl.js';
import { kelas } from '../services/kelas.js';
import PanelMaster from '../components/PanelMaster.jsx';
import KepalaHalaman from '../components/KepalaHalaman.jsx';
import Ikon from '../components/Ikon.jsx';

const TAB = {
  kategori: {
    label: 'Kategori',
    ikon: 'tag',
    endpoint: '/kategori',
    kolom: [{ nama: 'nama', label: 'Nama kategori', min: 2, max: 50 }],
  },
  laboratorium: {
    label: 'Laboratorium',
    ikon: 'lab',
    endpoint: '/laboratorium',
    kolom: [
      { nama: 'nama', label: 'Nama laboratorium', min: 3, max: 100 },
      { nama: 'lokasi', label: 'Lokasi', min: 3, max: 150 },
    ],
  },
};

export default function KelolaMasterPage() {
  const { query, gantiQuery } = useQueryUrl();
  const tabAktif = query.tab === 'laboratorium' ? 'laboratorium' : 'kategori';
  const { endpoint, kolom, ikon } = TAB[tabAktif];

  return (
    <>
      <KepalaHalaman
        judul="Kategori & laboratorium"
        ikon="tag"
        deskripsi="Data master yang dipakai untuk mengelompokkan alat. Data yang masih dipakai alat tidak bisa dihapus."
      />

      <div className="tab-pil" role="tablist" aria-label="Jenis data master">
        {Object.entries(TAB).map(([kunci, t]) => (
          <button
            key={kunci}
            id={`tab-${kunci}`}
            type="button"
            role="tab"
            aria-selected={tabAktif === kunci}
            aria-controls="panel-master"
            className={kelas(tabAktif === kunci && 'aktif')}
            onClick={() => gantiQuery({ tab: kunci })}
          >
            <Ikon nama={t.ikon} ukuran={16} />
            {t.label}
          </button>
        ))}
      </div>

      <div id="panel-master" role="tabpanel" aria-labelledby={`tab-${tabAktif}`}>
        {/* key: isian dan pesan tidak terbawa saat pindah tab */}
        <PanelMaster key={tabAktif} endpoint={endpoint} namaData={tabAktif} kolom={kolom} ikon={ikon} />
      </div>
    </>
  );
}
