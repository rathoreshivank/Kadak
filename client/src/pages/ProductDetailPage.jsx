import { useParams } from "react-router-dom";

export default function ProductDetailPage() {
  const { slug } = useParams();
  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-2xl font-semibold">Product: {slug}</h1>
      <p className="mt-2 text-sm text-[var(--color-muted)]">
        Gallery, tasting notes, variant picker, and Add to Cart (Phase 2).
      </p>
    </section>
  );
}
