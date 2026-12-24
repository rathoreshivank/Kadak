import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getProducts } from "../api/products.js";
import ProductCard from "../components/product/ProductCard.jsx";
import ProductCardSkeleton from "../components/product/ProductCardSkeleton.jsx";
import Button from "../components/ui/Button.jsx";

export default function HomePage() {
  const { data, isLoading } = useQuery({
    queryKey: ["products", "bestsellers"],
    queryFn: () => getProducts({ sort: "popular", limit: 4 }),
  });

  const bestsellers = data?.products || [];

  return (
    <>
      <section className="bg-bg-warm py-20 md:py-28">
        <div className="page-shell">
          <p className="font-sans text-label font-semibold uppercase tracking-nav text-muted">
            Indian Coffee &amp; Chai
          </p>
          <h1 className="mt-4 max-w-2xl font-display text-display md:text-display-lg">
            Roasted fresh, brewed <em>simply.</em>
          </h1>
          <p className="mt-4 max-w-lg text-body text-muted">
            Single-estate coffees and small-lot Indian teas sourced directly and
            packed to order.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link to="/shop">
              <Button variant="primary">Shop All</Button>
            </Link>
            <Link to="/shop?category=tea">
              <Button variant="outline">Explore Teas</Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-bg py-section">
        <div className="page-shell">
          <div className="flex items-end justify-between border-b border-border pb-5">
            <h2 className="font-display text-display">Bestsellers</h2>
            <Link
              to="/shop"
              className="font-sans text-label font-semibold uppercase tracking-caps text-ink underline underline-offset-4 hover:opacity-65"
            >
              View All
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4 md:gap-x-7">
            {isLoading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <ProductCardSkeleton key={i} />
                ))
              : bestsellers.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
          </div>
        </div>
      </section>
    </>
  );
}
