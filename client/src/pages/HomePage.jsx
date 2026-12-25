import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getProducts } from "../api/products.js";
import ProductGrid from "../components/product/ProductGrid.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";
const collections = [
  ["Single-estate", "Coffee", "category=coffee"],
  ["Spiced", "Masala Chai", "category=tea&teaType=Masala+Chai"],
  ["Full-bodied", "Dark roasts", "category=coffee&roastLevel=Dark"],
  ["Small-lot", "Tea", "category=tea"],
];
export default function HomePage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["products", "bestsellers"],
    queryFn: () => getProducts({ sort: "popular", limit: 4 }),
  });
  return (
    <>
      <section className="relative mx-auto max-w-page bg-bg-warm md:flex md:aspect-[3/1] md:min-h-80 md:items-center">
        <img
          src="/morning.jpg"
          alt="Filter coffee in a steel tumbler beside a glass of chai"
          fetchPriority="high"
          width="2172"
          height="724"
          className="aspect-[5/3] w-full object-cover object-[92%_center] md:absolute md:inset-0 md:size-full md:object-[60%_center]"
        />
        <div className="relative px-gutter py-9 text-center md:pl-[7%] md:text-left">
          <p className="caps">Indian coffee &amp; chai</p>
          <h1 className="mt-4 text-display-lg leading-[1.02] md:text-[clamp(44px,5vw,70px)]">
            Roasted fresh,
            <br />
            brewed <em>simply.</em>
          </h1>
          <Link
            className="caps mt-7 inline-flex bg-ink px-8 py-4 text-surface hover:bg-ink-soft"
            to="/shop"
          >
            Shop all
          </Link>
        </div>
      </section>
      <nav
        aria-label="Shop by collection"
        className="mx-auto grid max-w-page grid-cols-2 border-y border-border bg-bg-warm py-6 md:grid-cols-4 md:py-10"
      >
        {collections.map(([subtitle, title, query]) => (
          <Link
            key={title}
            to={"/shop?" + query}
            className="group border-border py-3 text-center odd:border-r md:[&:not(:last-child)]:border-r"
          >
            <span className="block font-display text-xl italic text-muted md:text-2xl">
              {subtitle}
            </span>
            <span className="caps mt-1 block group-hover:underline group-hover:underline-offset-4">
              {title}
            </span>
          </Link>
        ))}
      </nav>
      <section className="page-shell py-12 md:py-section">
        <div className="mb-9 flex items-baseline justify-between">
          <h2 className="text-display md:text-5xl">Bestsellers</h2>
          <Link className="caps underline underline-offset-4" to="/shop?sort=popular">
            View all
          </Link>
        </div>
        {error ? (
          <ErrorMessage message={error.message} />
        ) : (
          <ProductGrid loading={isLoading} products={data?.products || []} />
        )}
        {data?.products.length === 0 && <p>Our shelves are empty today.</p>}
      </section>
    </>
  );
}
