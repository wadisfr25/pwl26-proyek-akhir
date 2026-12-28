import { LABEL_STATUS } from '../services/format.js';

export default function StatusBadge({ status, terlambat = false }) {
  return (
    <>
      <span className={`badge badge-status status-${status.toLowerCase()}`}>{LABEL_STATUS[status] ?? status}</span>
      {terlambat && <span className="badge badge-status badge-terlambat">Terlambat</span>}
    </>
  );
}
