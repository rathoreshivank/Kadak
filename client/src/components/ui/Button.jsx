export default function Button({
  children,
  className = "",
  variant = "primary",
  type = "button",
  ...props
}) {
  const base =
    "inline-flex cursor-pointer items-center justify-center rounded-button px-7 py-3 text-nav font-medium uppercase tracking-caps transition-colors disabled:cursor-not-allowed disabled:opacity-50";

  const variants = {
    primary: "bg-ink text-surface hover:bg-ink-soft",
    mist: "bg-mist text-ink hover:bg-mist-deep",
    outline: "border border-border bg-transparent text-ink hover:bg-bg-warm",
  };

  return (
    <button
      type={type}
      className={`${base} ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
