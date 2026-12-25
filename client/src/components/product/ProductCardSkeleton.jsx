// Matches ProductCard's exact aspect-[3/4] layout to prevent layout shift (CLS)
export default function ProductCardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[3/4] w-full bg-bg-linen" />
      <div className="mt-4 h-9 md:h-[42px] lg:h-[21px] w-3/4 bg-border/60" />
      <div className="mt-1 h-5 w-1/2 bg-bg-subtle" />
      <div className="mt-4 flex gap-2">
        <div className="h-10 flex-1 bg-mist/60" />
        <div className="h-10 w-10 border border-border" />
      </div>
    </div>
  );
}
