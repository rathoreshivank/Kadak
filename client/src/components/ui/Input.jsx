export default function Input({ className = "", ...props }) {
  return (
    <input
      className={`w-full min-w-0 rounded-input border border-border bg-surface px-3 py-3 text-ink outline-none focus:border-ink ${className}`}
      {...props}
    />
  );
}
