import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency } from "../../utils/formatCurrency.js";
import { getProductBySlug } from "../../api/products.js";
import ProductImage from "./ProductImage.jsx";
export default function ProductCard({ product, onQuickView }) {
  const client = useQueryClient();
  const { slug, name, basePrice } = product;
  function warm() {
    client.prefetchQuery({ queryKey: ["product", slug], queryFn: () => getProductBySlug(slug) });
    import("../../pages/ProductDetailPage.jsx").catch(() => {});
  }
  return (
    <article className="min-w-0" onMouseEnter={warm} onFocus={warm}>
      <Link to={`/products/${slug}`} className="block">
        <div className="relative aspect-[3/4]">
          <ProductImage product={product} />
          <span className="absolute bottom-0 left-0 bg-mist px-3 py-1.5 text-card font-semibold">
            {formatCurrency(basePrice)}
          </span>
        </div>
        <p className="mt-4 line-clamp-2 h-9 text-label font-semibold uppercase tracking-caps md:h-[42px] md:text-card lg:h-[21px] lg:line-clamp-1">
          {name}
        </p>
        <p className="mt-1 h-5 truncate text-sm text-muted">
          {product.flavourProfile?.join(" · ") || product.category}
        </p>
      </Link>
      <button
        className="caps mt-4 flex h-10 w-full items-center bg-mist-deep hover:bg-mist"
        aria-label={`Quick view ${name}`}
        onClick={() => onQuickView(product)}
      >
        <span className="flex-1 text-[10px] sm:text-label">Quick view</span>
        <span className="grid h-full w-9 place-items-center border border-border bg-surface">
          <Plus size={16} strokeWidth={1.5} />
        </span>
      </button>
    </article>
  );
}
