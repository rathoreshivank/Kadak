import { useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import * as Dialog from "@radix-ui/react-dialog";
import { SlidersHorizontal, X } from "lucide-react";
import { getProductOptions, getProducts } from "../api/products.js";
import ProductGrid from "../components/product/ProductGrid.jsx";
import FilterSidebar from "../components/product/FilterSidebar.jsx";
import Button from "../components/ui/Button.jsx";
import EmptyState from "../components/ui/EmptyState.jsx";
import ErrorMessage from "../components/ui/ErrorMessage.jsx";

const readList = (params, key) => {
  const raw = params.get(key);
  return raw ? [...new Set(raw.split(",").filter(Boolean))] : [];
};

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const location = useLocation();
  useEffect(() => {
    if (location.hash === "#search") document.getElementById("catalog-search")?.focus();
  }, [location]);
  const urlSearch = searchParams.get("search") || "";
  const [searchInput, setSearchInput] = useState(urlSearch);
  const [lastSearch, setLastSearch] = useState(urlSearch);
  if (lastSearch !== urlSearch) {
    setLastSearch(urlSearch);
    setSearchInput(urlSearch);
  }

  const sort = searchParams.get("sort") || "newest";
  const page = Math.max(Number(searchParams.get("page")) || 1, 1);
  const filters = {
    category: readList(searchParams, "category"),
    roastLevel: readList(searchParams, "roastLevel"),
    teaType: readList(searchParams, "teaType"),
    flavourProfile: readList(searchParams, "flavourProfile"),
    drinkingPreference: readList(searchParams, "drinkingPreference"),
    minPrice: searchParams.get("minPrice") || "",
    maxPrice: searchParams.get("maxPrice") || "",
    inStock: searchParams.get("inStock") === "true",
  };

  // Debounce search input (300ms) so typing doesn't spam GET /api/products
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlSearch) return;

    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (trimmed) next.set("search", trimmed);
      else next.delete("search");
      next.delete("page");
      setSearchParams(next);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, urlSearch, searchParams, setSearchParams]);

  const queryParams = { sort, page, limit: 12 };
  const chips = [];
  for (const [key, value] of Object.entries({ ...filters, search: urlSearch })) {
    if (!value || (!value.length && value !== true)) continue;
    const multi = Array.isArray(value);
    queryParams[key] = multi ? value.join(",") : String(value);
    for (const item of multi ? value : [value]) chips.push({ key, item, multi });
  }
  function change(values) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete("page");
    setSearchParams(next);
  }

  const { data: options, error: optionError } = useQuery({
    queryKey: ["productOptions"],
    queryFn: getProductOptions,
    staleTime: 5 * 60 * 1000,
  });

  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: ["products", queryParams],
    queryFn: () => getProducts(queryParams),
    placeholderData: (prev) => prev,
  });

  const toggleMulti = (key, value) => {
    const next = new URLSearchParams(searchParams);
    const current = readList(searchParams, key);
    const updated = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];

    if (key === "category" && updated.length === 1) {
      const category = updated[0];
      next.delete(category === "tea" ? "roastLevel" : "teaType");
      const valid = filters.flavourProfile.filter((f) =>
        options?.FLAVOURS_BY_CATEGORY[category]?.includes(f),
      );
      if (valid.length) next.set("flavourProfile", valid.join(","));
      else next.delete("flavourProfile");
    }
    if (updated.length > 0) next.set(key, updated.join(","));
    else next.delete(key);

    next.delete("page");
    setSearchParams(next);
  };

  const toggleInStock = () => {
    const next = new URLSearchParams(searchParams);
    if (filters.inStock) next.delete("inStock");
    else next.set("inStock", "true");
    next.delete("page");
    setSearchParams(next);
  };

  const handleSort = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value && value !== "newest") next.set("sort", value);
    else next.delete("sort");
    next.delete("page");
    setSearchParams(next);
  };

  const goToPage = (nextPage) => {
    const next = new URLSearchParams(searchParams);
    if (nextPage > 1) next.set("page", String(nextPage));
    else next.delete("page");
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const clearAll = () => {
    setSearchInput("");
    setSearchParams({});
  };

  const products = data?.products || [];
  const totalPages = data?.totalPages || 1;
  const total = data?.total || 0;

  return (
    <section className="bg-bg py-8 md:py-12">
      <div className="page-shell">
        <div className="flex flex-col gap-6 border-b border-border pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-display md:text-5xl">
              {filters.category.length === 1 && filters.category[0] === "coffee" ? (
                <>
                  Shop <em>Coffee</em>
                </>
              ) : filters.category.length === 1 && filters.category[0] === "tea" ? (
                <>
                  Shop <em>Tea &amp; Chai</em>
                </>
              ) : (
                <>
                  Shop <em>Coffee &amp; Chai</em>
                </>
              )}
            </h1>
            <p className="mt-2 text-label uppercase tracking-caps text-muted">
              {isLoading ? (
                <span className="block h-[18px] w-20 animate-pulse bg-bg-subtle" />
              ) : (
                `${total} products`
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              id="catalog-search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search coffee or tea..."
              aria-label="Search products"
              className="w-full border border-border bg-surface px-3.5 py-2.5 text-[0.9375rem] text-ink outline-none focus:border-ink sm:w-56"
            />

            <select
              value={sort}
              onChange={(e) => handleSort(e.target.value)}
              aria-label="Sort products"
              className="min-w-0 flex-1 cursor-pointer border border-border bg-surface px-2 py-2.5 font-sans text-label font-medium uppercase tracking-caps text-ink outline-none focus:border-ink"
            >
              <option value="newest">Newest</option>
              <option value="popular">Bestsellers</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>

            <button
              type="button"
              id="filters-button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex cursor-pointer items-center gap-2 border border-border px-3.5 py-2.5 font-sans text-label font-medium uppercase tracking-caps text-ink lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} />
              Filters
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <FilterSidebar
              options={options}
              filters={filters}
              onToggleMulti={toggleMulti}
              onToggleInStock={toggleInStock}
              onClear={clearAll}
              onPrice={change}
            />
          </aside>

          <div className="min-w-0">
            {optionError && <ErrorMessage message={optionError.message} />}
            {!!chips.length && (
              <div className="mb-6 flex flex-wrap gap-2">
                {chips.map(({ key, item, multi }) => (
                  <button
                    key={key + item}
                    className="flex max-w-full items-center gap-2 bg-bg-subtle px-3 py-2 text-sm wrap-anywhere"
                    onClick={() => (multi ? toggleMulti(key, item) : change({ [key]: "" }))}
                  >
                    {key === "inStock"
                      ? "In stock"
                      : key === "minPrice"
                        ? "From ₹" + item
                        : key === "maxPrice"
                          ? "Up to ₹" + item
                          : item}
                    <X size={14} strokeWidth={1.5} />
                  </button>
                ))}
              </div>
            )}
            <div
              aria-busy={isFetching}
              className={`border-t transition-opacity ${isFetching && !isLoading ? "refreshing" : "border-transparent"}`}
            >
              {error ? (
                <ErrorMessage message={error.message} />
              ) : isLoading ? (
                <ProductGrid loading count={12} />
              ) : products.length === 0 ? (
                <EmptyState
                  title="No products found"
                  description="Try clearing a filter or searching for another coffee or tea."
                  action={
                    <Button variant="outline" onClick={clearAll}>
                      Clear Filters
                    </Button>
                  }
                />
              ) : (
                <>
                  <ProductGrid products={products} count={12} />

                  {totalPages > 1 && (
                    <div className="mt-14 flex flex-wrap items-center justify-center gap-3 border-t border-border pt-8">
                      <Button
                        variant="outline"
                        disabled={page <= 1}
                        onClick={() => goToPage(page - 1)}
                      >
                        Previous
                      </Button>
                      <span className="font-sans text-label uppercase tracking-caps text-muted">
                        Page {page} of {totalPages}
                      </span>
                      <Button
                        variant="outline"
                        disabled={page >= totalPages}
                        onClick={() => goToPage(page + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile filter drawer powered by unstyled Radix Dialog */}
      <Dialog.Root open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/35" />
          <Dialog.Content
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              document.getElementById("filters-button")?.focus();
            }}
            className="fixed inset-y-0 left-0 z-50 w-full max-w-xs overflow-y-auto border-r border-border bg-surface p-6 outline-none"
          >
            <div className="mb-6 flex items-center justify-between">
              <Dialog.Title className="font-sans text-nav font-semibold uppercase tracking-caps text-ink">
                Filters
              </Dialog.Title>
              <Dialog.Close
                aria-label="Close filters"
                className="cursor-pointer text-ink hover:opacity-65"
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </Dialog.Close>
            </div>
            <Dialog.Description className="sr-only">
              Filter products by category, roast level, tea type, flavour, and stock.
            </Dialog.Description>
            <FilterSidebar
              options={options}
              filters={filters}
              onToggleMulti={toggleMulti}
              onToggleInStock={toggleInStock}
              onClear={clearAll}
              onPrice={change}
            />
            <Dialog.Close className="action mt-6 w-full">Show products</Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}
