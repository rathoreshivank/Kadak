import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getProducts, getProductBySlug } from "../api/products.js";
import ProductPurchase from "../components/product/ProductPurchase.jsx";
import ProductGrid from "../components/product/ProductGrid.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";

function Related({ category, slug }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["products", "related", category],
    queryFn: () => getProducts({ category, limit: 5 }),
  });
  const products = (data?.products || []).filter((p) => p.slug !== slug).slice(0, 4);
  if (!isLoading && !products.length && !error) return null;
  return (
    <section className="relative mx-auto max-w-page overflow-hidden bg-bg-warm py-12 md:py-20">
      <div
        aria-hidden="true"
        className="dots pointer-events-none absolute -top-10 -left-16 h-64 w-64 [mask-image:radial-gradient(closest-side,black,transparent)]"
      />
      <div className="page-shell relative">
        <h2 className="text-center font-sans text-base font-extrabold uppercase tracking-[0.16em] text-ink sm:text-lg">
          You may also like
        </h2>
        <p className="mt-2 text-center font-display text-xl font-medium italic text-ink-soft">
          More {category === "tea" ? "teas" : "coffees"} from our shelves
        </p>
        <div className="mt-10">
          {error ? (
            <ErrorMessage message={error.message} />
          ) : (
            <ProductGrid loading={isLoading} products={products} />
          )}
        </div>
        <div className="mt-10 text-center">
          <Link
            to={`/shop?category=${category}`}
            className="caps text-ink-soft underline underline-offset-4 hover:text-ink"
          >
            View all {category === "tea" ? "tea & chai" : "coffee"}
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { data: product, error } = useQuery({
    queryKey: ["product", slug],
    queryFn: () => getProductBySlug(slug),
  });
  if (error || (product && !product.variants))
    return (
      <div className="page-shell py-section">
        {!error || error.status === 404 ? (
          <EmptyState
            title="Product unavailable"
            action={
              <Link className="action" to="/shop">
                Shop all
              </Link>
            }
          />
        ) : (
          <ErrorMessage message={error.message} />
        )}
      </div>
    );
  if (!product)
    return (
      <div className="page-shell grid gap-12 py-12 md:grid-cols-2">
        <div className="aspect-[3/4] animate-pulse bg-bg-linen" />
        <Skeleton rows={5} />
      </div>
    );
  return (
    <>
      <div className="page-shell py-8 md:py-12">
        <ProductPurchase key={slug} product={product} />
      </div>
      <Related category={product.category} slug={slug} />
    </>
  );
}
