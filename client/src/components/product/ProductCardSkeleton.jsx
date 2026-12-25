// Matches ProductCard's borderless 4:5 layout to prevent layout shift (CLS)
export default function ProductCardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[4/5] w-full border border-border bg-bg-linen" />
      <div className="mt-3 h-7 w-16 bg-mist/60" />
      <div className="mt-2.5 h-[2.6em] w-3/4 bg-border/60 text-[12px] sm:text-[13px]" />
      <div className="mt-1.5 h-4 w-1/2 bg-bg-subtle" />
      <div className="mt-3.5 h-10 w-full bg-mist/50" />
    </div>
  );
}
