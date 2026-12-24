export default function Input({ className = "", ...props }) {
  return (
    <input
      className={`w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)] ${className}`}
      {...props}
    />
  );
}
