import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency } from "../../utils/formatCurrency.js";
import { getProductBySlug } from "../../api/products.js";
import ProductImage from "./ProductImage.jsx";

// Borderless card: image, price tag, name, notes and a quick-view button.
export default function ProductCard({ product, onQuickView }) {
  const client = useQueryClient();
  const { slug, name, basePrice } = product;
  const subtitle = product.flavourProfile?.length
    ? product.flavourProfile.join(", ")
    : product.quickFacts?.origin || product.category;

  function warm() {
    client.prefetchQuery({ queryKey: ["product", slug], queryFn: () => getProductBySlug(slug) });
    import("../../pages/ProductDetailPage.jsx").catch(() => {});
  }

  return (
    <article className="group flex min-w-0 flex-col" onMouseEnter={warm} onFocus={warm}>
      <Link to={`/products/${slug}`} className="block">
        <div className="relative aspect-[4/5] overflow-hidden border border-border bg-bg-linen transition-opacity duration-200 group-hover:opacity-90">
          <ProductImage product={product} />
        </div>
        <span className="mt-3 inline-block bg-mist px-3 py-1.5 text-[15px] font-bold text-ink">
          {formatCurrency(basePrice)}
        </span>
        <p
          title={name}
          className="mt-2.5 line-clamp-2 min-h-[2.6em] font-sans text-[13px] font-bold uppercase leading-[1.3] tracking-[0.05em] text-ink sm:text-[14px]"
        >
          {name}
        </p>
        <p className="mt-1 line-clamp-1 text-[13.5px] capitalize text-ink-soft">{subtitle}</p>
      </Link>
      <button
        type="button"
        className="mt-3.5 flex h-10 w-full items-stretch text-ink"
        aria-label={`Quick view ${name}`}
        onClick={() => onQuickView(product)}
      >
        <span className="flex flex-1 items-center justify-center bg-mist-deep text-xs font-bold uppercase tracking-[0.12em] text-surface transition-colors hover:bg-ink">
          Quick view
        </span>
        <span className="grid w-10 place-items-center border border-l-0 border-mist-deep bg-surface text-ink">
          <Plus size={16} strokeWidth={2} />
        </span>
      </button>
    </article>
  );
}
