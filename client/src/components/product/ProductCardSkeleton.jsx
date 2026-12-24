// Matches ProductCard's exact aspect-[3/4] layout to prevent layout shift (CLS)
export default function ProductCardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[3/4] w-full bg-bg-linen" />
      <div className="mt-3.5 h-4 w-3/4 bg-border/60" />
      <div className="mt-4 flex gap-2">
        <div className="h-9 flex-1 bg-mist/60" />
        <div className="h-9 w-10 border border-border" />
      </div>
    </div>
  );
}
