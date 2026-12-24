export default function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-lg border border-dashed border-[var(--color-border)] p-10 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      {description && (
        <p className="mt-2 text-sm text-[var(--color-muted)]">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
