export default function StatusBadge({ status }) {
  const getVariant = (s) => {
    switch (s?.toLowerCase()) {
      case 'available': return 'success';
      case 'occupied': return 'danger';
      case 'maintenance': return 'warning';
      case 'paid': return 'success';
      case 'partial': return 'warning';
      case 'unpaid': return 'danger';
      case 'individual': return 'info';
      case 'group': return 'primary';
      default: return 'neutral';
    }
  };

  const variant = getVariant(status);

  return (
    <span className={`badge badge-${variant}`}>
      <span className="badge-dot" />
      {status}
    </span>
  );
}
