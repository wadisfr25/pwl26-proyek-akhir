import { Link } from 'react-router';
import { api } from '../services/api.js';
import { useMuat } from '../hooks/useMuat.js';
import { formatTanggal, inisial, LABEL_ROLE } from '../services/format.js';
import KeadaanMuat from '../components/KeadaanMuat.jsx';
import KepalaHalaman from '../components/KepalaHalaman.jsx';
import Ikon from '../components/Ikon.jsx';

export default function ProfilPage() {
  const { data: user, memuat, error, muat } = useMuat(() => api('/auth/saya'));

  return (
    <>
      <KepalaHalaman judul="Profil" ikon="profil" deskripsi="Data akun yang Anda pakai untuk masuk ke SiPinjam." />

      <KeadaanMuat memuat={memuat} error={error} onCobaLagi={muat}>
        {user && <KartuProfil user={user} />}
      </KeadaanMuat>
    </>
  );
}

function KartuProfil({ user }) {
  const role = LABEL_ROLE[user.role] ?? user.role;

  return (
    <section className="kartu kartu-profil">
      <div className="kepala-profil">
        <span className={`avatar avatar-besar avatar-${user.role}`} aria-hidden="true">
          {inisial(user.nama)}
        </span>
        <div>
          <h2>{user.nama}</h2>
          <span className={`badge role-${user.role}`}>{role}</span>
        </div>
      </div>

      <dl className="grid-info">
        <div>
          <dt>
            <Ikon nama="surat" ukuran={16} /> Email
          </dt>
          <dd>{user.email}</dd>
        </div>
        {user.nim && (
          <div>
            <dt>
              <Ikon nama="kartuId" ukuran={16} /> NIM
            </dt>
            <dd>{user.nim}</dd>
          </div>
        )}
        <div>
          <dt>
            <Ikon nama="perisai" ukuran={16} /> Role
          </dt>
          <dd>{role}</dd>
        </div>
        <div>
          <dt>
            <Ikon nama="kalender" ukuran={16} /> Terdaftar sejak
          </dt>
          <dd>{formatTanggal(user.createdAt)}</dd>
        </div>
      </dl>

      <div className="grup-tombol">
        <Link to="/peminjaman" className="tombol tombol-sekunder">
          <Ikon nama="daftar" ukuran={18} />
          {user.role === 'laboran' ? 'Semua peminjaman' : 'Peminjaman saya'}
        </Link>
      </div>
    </section>
  );
}
