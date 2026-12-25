import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ProductCard from "./ProductCard.jsx";
import ProductCardSkeleton from "./ProductCardSkeleton.jsx";
import ProductQuickView from "./ProductQuickView.jsx";

// Horizontal, swipeable product row with prev/next arrows (snap scrolling, no JS animation).
export default function ProductCarousel({ products, loading, label = "Products" }) {
  const track = useRef(null);
  const [selected, setSelected] = useState(null);
  const items = loading ? Array.from({ length: 4 }) : products;

  function scroll(direction) {
    const el = track.current;
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: "smooth" });
  }

  const arrow =
    "absolute top-[34%] z-10 hidden h-10 w-10 place-items-center rounded-full border border-border bg-surface text-ink transition-colors hover:border-ink md:grid";

  return (
    <div className="relative">
      <div
        ref={track}
        role="region"
        aria-label={label}
        tabIndex={0}
        className="no-scrollbar -mx-gutter flex snap-x snap-mandatory scroll-px-gutter gap-4 overflow-x-auto px-gutter pb-1 outline-none md:mx-0 md:gap-7 md:scroll-px-0 md:px-0"
      >
        {items.map((product, i) => (
          <div
            key={loading ? i : product._id}
            className="w-[70%] shrink-0 snap-start sm:w-[calc((100%-1rem)/2)] md:w-[calc((100%-3.5rem)/3)] lg:w-[calc((100%-5.25rem)/4)]"
          >
            {loading ? (
              <ProductCardSkeleton />
            ) : (
              <ProductCard product={product} onQuickView={setSelected} />
            )}
          </div>
        ))}
      </div>
      {!loading && products.length > 4 && (
        <>
          <button
            type="button"
            aria-label="Previous products"
            onClick={() => scroll(-1)}
            className={`${arrow} -left-5`}
          >
            <ChevronLeft size={18} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            aria-label="Next products"
            onClick={() => scroll(1)}
            className={`${arrow} -right-5`}
          >
            <ChevronRight size={18} strokeWidth={1.5} />
          </button>
        </>
      )}
      {selected && <ProductQuickView product={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
