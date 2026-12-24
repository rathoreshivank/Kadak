import { useParams } from "react-router-dom";

export default function OrderDetailPage() {
  const { id } = useParams();
  return (
    <section className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-2xl font-semibold">Order #{id}</h1>
      <p className="mt-2 text-sm text-[var(--color-muted)]">
        Order details from GET /api/orders/:id (Phase 3).
      </p>
    </section>
  );
}
