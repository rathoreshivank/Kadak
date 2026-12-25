import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import * as api from "../../api/products.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import AdminNav from "../../components/admin/AdminNav.jsx";
import Pager from "../../components/admin/Pager.jsx";
import ProductEditor from "../../components/admin/ProductEditor.jsx";
import ProductImage from "../../components/product/ProductImage.jsx";
import Button from "../../components/ui/Button.jsx";
import Input from "../../components/ui/Input.jsx";
import ErrorMessage from "../../components/ui/ErrorMessage.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import Modal from "../../components/ui/Modal.jsx";

function Stock({ slug }) {
  const [enabled, setEnabled] = useState(false);
  const { data, error, isFetching, refetch, isStale } = useQuery({
    queryKey: ["product", slug],
    queryFn: () => api.getProductBySlug(slug),
    enabled,
    refetchOnWindowFocus: false,
  });
  if (isFetching) return "Checking…";
  if (enabled && data?.variants && !isStale)
    return data.variants.reduce((sum, v) => sum + v.stock, 0);
  return (
    <button className="underline" onClick={() => (enabled ? refetch() : setEnabled(true))}>
      {error ? "Retry" : "Check stock"}
    </button>
  );
}

const categories = [
  { label: "All", value: "" },
  { label: "Coffee", value: "coffee" },
  { label: "Tea", value: "tea" },
];

export default function AdminProductsPage() {
  const client = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [modal, setModal] = useState(null);
  const params = {
    page,
    limit: 50,
    ...(search ? { search } : {}),
    ...(category ? { category } : {}),
  };
  const { data, error, isLoading, isFetching, isPlaceholderData } = useQuery({
    queryKey: ["products", "admin", params],
    queryFn: () => api.getProducts(params),
    placeholderData: (prev) => prev,
  });
  const product = modal?.product;
  const deleting = modal?.action === "Delete";
  const mutation = useMutation({
    mutationFn: (payload) =>
      deleting
        ? api.deleteProduct(product._id)
        : product
          ? api.updateProduct(product._id, payload)
          : api.createProduct(payload),
    onSuccess: (result) => {
      for (const slug of new Set([product?.slug, result.slug]))
        if (slug) client.invalidateQueries({ queryKey: ["product", slug] });
      client.invalidateQueries({ queryKey: ["products"] });
      client.invalidateQueries({ queryKey: ["cart"] });
      if (deleting && data.products.length === 1 && page > 1) setPage(page - 1);
      toast.success(deleting ? "Product deleted" : "Product saved");
      setModal(null);
    },
  });
  function open(action, product) {
    mutation.reset();
    setModal({ action, product });
  }
  return (
    <section className="page-shell py-12">
      <AdminNav />
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-display-lg">Products</h1>
          {data && (
            <p className="mt-1 text-sm text-muted">
              {data.total} {data.total === 1 ? "product" : "products"}
            </p>
          )}
        </div>
        <Button onClick={() => open("Create")}>Create product</Button>
      </div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div
          role="group"
          aria-label="Filter by category"
          className="inline-flex border border-border"
        >
          {categories.map(({ label, value }) => {
            const active = category === value;
            return (
              <button
                key={label}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setCategory(value);
                  setPage(1);
                }}
                className={`border-r border-border px-5 py-2.5 font-sans text-xs font-bold uppercase tracking-caps last:border-r-0 transition-colors ${
                  active ? "bg-ink text-surface" : "bg-surface text-ink hover:bg-bg-subtle"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        <form
          className="flex w-full max-w-md"
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(e.currentTarget.elements.term.value.trim());
            setPage(1);
          }}
        >
          <Input
            type="search"
            name="term"
            aria-label="Search products"
            placeholder="Product name or tasting note"
          />
          <Button type="submit" variant="mist">
            Search
          </Button>
        </form>
      </div>
      {error && <ErrorMessage message={error.message} />}
      <div
        aria-busy={isFetching}
        className={`overflow-x-auto border-t transition-opacity ${isFetching && !isLoading ? "refreshing" : "border-transparent"}`}
      >
        <table className="ledger">
          <thead>
            <tr>
              {["Product", "Category", "From", "Total stock", "Actions"].map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data?.products.map((p) => (
              <tr key={p._id}>
                <td>
                  <div className="flex items-center gap-4">
                    <div className="relative h-20 w-16 shrink-0">
                      <ProductImage mini product={p} />
                    </div>
                    {p.name}
                  </div>
                </td>
                <td>{p.category}</td>
                <td>{formatCurrency(p.basePrice)}</td>
                <td>
                  <Stock key={p.slug} slug={p.slug} />
                </td>
                <td className="caps whitespace-nowrap">
                  <button disabled={isPlaceholderData} onClick={() => open("Edit", p)}>
                    Edit
                  </button>
                  <button
                    className="ml-5 text-sold-out"
                    disabled={isPlaceholderData}
                    onClick={() => open("Delete", p)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {isLoading && <Skeleton rows={6} columns={5} height="h-28" />}
        {data && !data.products.length && <p className="py-10">No matching products.</p>}
      </div>
      <Pager page={page} data={data} setPage={setPage} />
      {modal && (
        <Modal
          small={deleting}
          title={modal.action + " product"}
          onClose={() => {
            if (!mutation.isPending) setModal(null);
          }}
        >
          {deleting ? (
            <>
              <p className="mb-6">
                Delete {product.name}? This removes it from the shop and existing carts.
              </p>
              <Button disabled={mutation.isPending} onClick={() => mutation.mutate()}>
                Delete product
              </Button>
              <button
                className="caps ml-4"
                disabled={mutation.isPending}
                onClick={() => setModal(null)}
              >
                Cancel
              </button>
            </>
          ) : (
            <ProductEditor
              slug={product?.slug}
              save={mutation.mutate}
              pending={mutation.isPending}
            />
          )}
          {mutation.error && <ErrorMessage message={mutation.error.message} />}
        </Modal>
      )}
    </section>
  );
}
