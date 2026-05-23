export default function EmptyState({ icon: Icon, message }) {
  return (
    <div className="empty-state">
      {Icon && <Icon size={48} />}
      <p>{message || 'No data found'}</p>
    </div>
  );
}
