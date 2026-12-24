import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { formatCurrency } from "../../utils/formatCurrency.js";
import { optimizeImage } from "../../utils/optimizeImage.js";

// Simple Blue Tokai-inspired card: image, price badge, name, Add to Cart + "+".
// tastingNotes and quickFacts intentionally live on ProductView / ProductDetailPage.
export default function ProductCard({ product, onQuickView }) {
  const imageUrl = optimizeImage(product.images?.[0], 480);

  return (
    <article className="group flex h-full flex-col">
      <Link to={`/products/${product.slug}`} className="relative block overflow-hidden bg-bg-linen">
        <div className="aspect-[3/4] w-full">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center border border-border/70 px-6 text-center">
              <span className="text-label font-medium uppercase tracking-nav text-muted">
                {product.category === "tea" ? "Small-Lot Tea" : "Roasted Coffee"}
              </span>
              <span className="mt-2 font-display text-[1.5rem] leading-tight text-ink">
                {product.name}
              </span>
            </div>
          )}
        </div>

        <span className="absolute bottom-0 left-0 bg-mist px-3 py-1.5 font-sans text-card font-semibold text-ink">
          {formatCurrency(product.basePrice)}
        </span>
      </Link>

      <div className="flex flex-1 flex-col pt-3.5">
        <Link
          to={`/products/${product.slug}`}
          className="line-clamp-1 font-sans text-card font-semibold uppercase tracking-[0.06em] text-ink hover:opacity-65"
        >
          {product.name}
        </Link>

        <div className="mt-auto flex items-stretch gap-2 pt-4">
          {onQuickView ? (
            <button
              type="button"
              onClick={() => onQuickView(product)}
              className="flex-1 cursor-pointer bg-mist px-4 py-2.5 font-sans text-label font-semibold uppercase tracking-caps text-ink transition-colors hover:bg-mist-deep"
            >
              Add to Cart
            </button>
          ) : (
            <Link
              to={`/products/${product.slug}`}
              className="flex flex-1 items-center justify-center bg-mist px-4 py-2.5 font-sans text-label font-semibold uppercase tracking-caps text-ink transition-colors hover:bg-mist-deep"
            >
              Add to Cart
            </Link>
          )}

          {onQuickView ? (
            <button
              type="button"
              onClick={() => onQuickView(product)}
              aria-label={`Quick view ${product.name}`}
              className="flex w-10 cursor-pointer items-center justify-center border border-border text-ink transition-colors hover:border-ink"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
            </button>
          ) : (
            <Link
              to={`/products/${product.slug}`}
              aria-label={`View ${product.name}`}
              className="flex w-10 items-center justify-center border border-border text-ink transition-colors hover:border-ink"
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
