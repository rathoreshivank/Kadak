// Kadak Coffee & Chai wordmark (transparent PNG, trimmed and 2x for sharp rendering)
export default function BrandLogo({ compact = false, className = "" }) {
  return (
    <img
      src="/logo.png"
      alt="Kadak Coffee & Chai"
      width="508"
      height="160"
      decoding="async"
      className={`block w-auto ${compact ? "h-9" : "h-10 sm:h-11 lg:h-12"} ${className}`}
    />
  );
}
