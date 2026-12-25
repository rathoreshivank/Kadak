import { useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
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

const PAGE_SIZE = 12;

const banners = {
  all: {
    image: "/morning.webp",
    eyebrow: "Roasted fresh, packed to order",
    title: (
      <>
        Shop <em>Coffee &amp; Chai</em>
      </>
    ),
  },
  coffee: {
    image: "/hero-coffee.webp",
    eyebrow: "Chikmagalur · Coorg · Nilgiris",
    title: (
      <>
        Single-estate <em>Coffee</em>
      </>
    ),
  },
  tea: {
    image: "/hero-tea.webp",
    eyebrow: "Assam · Darjeeling · Spices",
    title: (
      <>
        Tea &amp; <em>Masala Chai</em>
      </>
    ),
  },
};

// Page numbers with ellipses, e.g. 1 … 4 5 6 … 12
function pageWindow(page, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const result = [];
  sorted.forEach((p, i) => {
    if (i && p - sorted[i - 1] > 1) result.push("gap-" + p);
    result.push(p);
  });
  return result;
}

const chipLabel = (key, item) =>
  key === "inStock"
    ? "In stock"
    : key === "minPrice"
      ? "From ₹" + item
      : key === "maxPrice"
        ? "Up to ₹" + item
        : key === "search"
          ? `“${item}”`
          : item;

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

  const queryParams = { sort, page, limit: PAGE_SIZE };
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
  const firstShown = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const lastShown = Math.min(page * PAGE_SIZE, total);
  const banner =
    filters.category.length === 1 ? banners[filters.category[0]] || banners.all : banners.all;
  const pill =
    "h-11 rounded-full border text-sm outline-none transition-colors focus:border-ink/40";

  return (
    <section className="bg-bg pb-14 md:pb-section">
      {/* Category-aware page banner with a scalloped bottom edge */}
      <div className="page-shell pt-5 md:pt-8">
        <div className="scallop-bottom relative h-44 overflow-hidden bg-bg-warm sm:h-52 md:h-64">
          <img
            src={banner.image}
            alt=""
            width="2172"
            height="724"
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 size-full object-cover object-[75%_center]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-bg-warm/95 via-bg-warm/75 to-transparent md:via-bg-warm/45"
          />
          <div className="relative flex h-full flex-col justify-center px-6 pb-3 md:px-12">
            <p className="caps text-muted">{banner.eyebrow}</p>
            <h1 className="mt-2 font-display text-display font-medium md:text-5xl">{banner.title}</h1>
          </div>
        </div>
      </div>

      <div className="page-shell">
        {/* Toolbar: result count, search, sort */}
        <div className="flex flex-col gap-4 border-b border-border py-6 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-muted" aria-live="polite">
            {isLoading ? (
              <span className="block h-5 w-44 animate-pulse rounded-full bg-bg-subtle" />
            ) : total ? (
              <>
                Showing{" "}
                <span className="font-semibold text-ink">
                  {firstShown}–{lastShown}
                </span>{" "}
                of <span className="font-semibold text-ink">{total}</span>{" "}
                {total === 1 ? "product" : "products"}
              </>
            ) : (
              "No matching products"
            )}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <label className="relative w-full sm:w-72">
              <Search
                size={16}
                strokeWidth={1.75}
                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                id="catalog-search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search coffee, chai, notes…"
                aria-label="Search products"
                className={`${pill} w-full border-transparent bg-bg-subtle pr-10 pl-11 text-ink placeholder:text-muted focus:bg-surface [&::-webkit-search-cancel-button]:appearance-none`}
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchInput("")}
                  className="absolute top-1/2 right-3 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-border hover:text-ink"
                >
                  <X size={14} strokeWidth={1.75} />
                </button>
              )}
            </label>

            <label className="relative min-w-0 flex-1 sm:flex-none">
              <span className="sr-only">Sort products</span>
              <select
                value={sort}
                onChange={(e) => handleSort(e.target.value)}
                className={`${pill} w-full appearance-none border-border bg-surface pr-10 pl-4 font-medium text-ink`}
              >
                <option value="newest">Sort: Newest</option>
                <option value="popular">Sort: Bestsellers</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
              <ChevronDown
                size={16}
                strokeWidth={1.75}
                className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-muted"
              />
            </label>

            <button
              type="button"
              id="filters-button"
              onClick={() => setMobileFiltersOpen(true)}
              className={`${pill} inline-flex items-center gap-2 border-border px-4 font-medium text-ink lg:hidden`}
            >
              <SlidersHorizontal size={16} strokeWidth={1.75} />
              Filters
              {chips.length > 0 && (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1.5 text-[10px] font-semibold text-surface">
                  {chips.length}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <div className="filter-scroll sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-4">
              <FilterSidebar
                options={options}
                filters={filters}
                onToggleMulti={toggleMulti}
                onToggleInStock={toggleInStock}
                onClear={clearAll}
                onPrice={change}
              />
            </div>
          </aside>

          <div className="min-w-0">
            {optionError && <ErrorMessage message={optionError.message} />}
            {!!chips.length && (
              <div className="mb-7 flex flex-wrap items-center gap-2">
                {chips.map(({ key, item, multi }) => (
                  <button
                    key={key + item}
                    type="button"
                    aria-label={`Remove filter ${chipLabel(key, item)}`}
                    className="flex max-w-full items-center gap-1.5 rounded-full bg-mist px-3.5 py-1.5 text-xs font-medium capitalize text-ink transition-colors hover:bg-mist-deep wrap-anywhere"
                    onClick={() =>
                      key === "search"
                        ? setSearchInput("")
                        : multi
                          ? toggleMulti(key, item)
                          : change({ [key]: "" })
                    }
                  >
                    {chipLabel(key, item)}
                    <X size={13} strokeWidth={2} />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={clearAll}
                  className="ml-1 text-xs font-medium text-muted underline underline-offset-4 hover:text-ink"
                >
                  Clear all
                </button>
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
                    <nav
                      aria-label="Pagination"
                      className="mt-16 flex flex-wrap items-center justify-center gap-1.5"
                    >
                      <button
                        type="button"
                        aria-label="Previous page"
                        disabled={page <= 1}
                        onClick={() => goToPage(page - 1)}
                        className="grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-bg-subtle"
                      >
                        <ChevronLeft size={18} strokeWidth={1.5} />
                      </button>
                      {pageWindow(page, totalPages).map((p) =>
                        typeof p === "string" ? (
                          <span key={p} className="px-1 text-muted">
                            …
                          </span>
                        ) : (
                          <button
                            key={p}
                            type="button"
                            aria-current={p === page ? "page" : undefined}
                            onClick={() => goToPage(p)}
                            className={`grid h-10 min-w-10 place-items-center rounded-full px-2 text-sm font-medium transition-colors ${
                              p === page ? "bg-ink text-surface" : "text-ink hover:bg-bg-subtle"
                            }`}
                          >
                            {p}
                          </button>
                        ),
                      )}
                      <button
                        type="button"
                        aria-label="Next page"
                        disabled={page >= totalPages}
                        onClick={() => goToPage(page + 1)}
                        className="grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-bg-subtle"
                      >
                        <ChevronRight size={18} strokeWidth={1.5} />
                      </button>
                    </nav>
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
