import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getProducts, getProductBySlug } from "../api/products.js";
import ProductPurchase from "../components/product/ProductPurchase.jsx";
import ProductGrid from "../components/product/ProductGrid.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";

const labels = {
  origin: "Origin",
  altitude: "Altitude",
  brewTemp: "Brew temperature",
  steepTime: "Steep time",
  caffeine: "Caffeine",
};
function Related({ category, slug }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["products", "related", category],
    queryFn: () => getProducts({ category, limit: 4 }),
  });
  const products = data?.products.filter((p) => p.slug !== slug) || [];
  if (!isLoading && !products.length && !error) return null;
  return (
    <section className="bg-bg-warm py-section">
      <div className="page-shell">
        <h2 className="mb-8 text-display">
          More {category} to <em>try</em>
        </h2>
        {error ? (
          <ErrorMessage message={error.message} />
        ) : (
          <ProductGrid loading={isLoading} products={products} />
        )}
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
  const facts = Object.keys(labels).filter((k) => product.quickFacts?.[k]);
  return (
    <>
      <div className="page-shell py-12">
        <ProductPurchase key={slug} product={product} />
        {!!product.tastingNotes?.length && (
          <section className="mt-12">
            <h2 className="text-display">Tasting notes</h2>
            <ul className="mt-4 flex flex-wrap gap-5">
              {product.tastingNotes.map((note, i) => (
                <li key={i}>{note}</li>
              ))}
            </ul>
          </section>
        )}
        {!!facts.length && (
          <dl className="mt-8 grid grid-cols-2 divide-x divide-border border-y border-border md:grid-cols-5">
            {facts.map((k) => (
              <div key={k} className="p-4">
                <dt className="caps text-muted">{labels[k]}</dt>
                <dd className="mt-2">{product.quickFacts[k]}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <Related category={product.category} slug={slug} />
    </>
  );
}
