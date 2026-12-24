const VARIANT_MAP = {
  CONFIRMED: 'badge-success',
  COMPLETED: 'badge-info',
  SUCCESS: 'badge-success',
  healthy: 'badge-success',
  PENDING: 'badge-warning',
  CANCELLED: 'badge-danger',
  REJECTED: 'badge-danger',
  FAILED: 'badge-danger',
  unhealthy: 'badge-danger',
  REFUNDED: 'badge-info',
};

export default function StatusBadge({ status }) {
  const cls = VARIANT_MAP[status] || 'badge-info';
  return <span className={`badge ${cls}`}>{status}</span>;
}
