import { useState } from "react";
import ProductCard from "./ProductCard.jsx";
import ProductCardSkeleton from "./ProductCardSkeleton.jsx";
import ProductQuickView from "./ProductQuickView.jsx";

export default function ProductGrid({ products, loading, count = 4 }) {
  const [selected, setSelected] = useState(null);
  return (
    <>
      <div
        className={`grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-7 ${count === 4 ? "lg:grid-cols-4" : "md:grid-cols-3"}`}
      >
        {loading
          ? Array.from({ length: count }, (_, i) => <ProductCardSkeleton key={i} />)
          : products.map((product) => (
              <ProductCard key={product._id} product={product} onQuickView={setSelected} />
            ))}
      </div>
      {selected && <ProductQuickView product={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
