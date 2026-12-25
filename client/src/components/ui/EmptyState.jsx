export default function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-none border border-border px-5 py-10 text-center">
      <h2 className="text-display">{title}</h2>
      {description && <p className="mt-2 text-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
