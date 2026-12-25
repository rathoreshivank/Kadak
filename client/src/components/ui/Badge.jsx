const styles = {
  default: "bg-bg-subtle text-muted",
  mist: "bg-mist",
  soldOut: "text-sold-out bg-bg-warm",
  ink: "bg-ink text-surface",
};
export default function Badge({ variant = "default", children }) {
  return (
    <span className={`caps inline-flex items-center px-2 py-1 ${styles[variant]}`}>{children}</span>
  );
}
