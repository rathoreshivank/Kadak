function FilterGroup({ title, options, selected, onToggle }) {
  if (!options?.length) return null;

  return (
    <div className="border-b border-border pb-6">
      <h3 className="font-sans text-label font-semibold uppercase tracking-caps text-ink">
        {title}
      </h3>
      <div className="mt-3 flex flex-col gap-2">
        {options.map((option) => {
          const isActive = selected.includes(option);
          return (
            <label
              key={option}
              className="flex cursor-pointer items-center gap-2.5 text-[0.9375rem] text-ink-soft hover:text-ink"
            >
              <input
                type="checkbox"
                checked={isActive}
                onChange={() => onToggle(option)}
                className="h-3.5 w-3.5 cursor-pointer accent-ink"
              />
              <span className="capitalize">{option}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

// Restrained filter sidebar backed by GET /api/products/options
export default function FilterSidebar({
  options,
  filters,
  onToggleMulti,
  onToggleInStock,
  onClear,
  onPrice,
}) {
  if (!options) return null;

  const hasCoffee = filters.category.length === 0 || filters.category.includes("coffee");
  const hasTea = filters.category.length === 0 || filters.category.includes("tea");
  const activeFlavours =
    filters.category.length === 1
      ? options.FLAVOURS_BY_CATEGORY?.[filters.category[0]] || []
      : options.ALL_FLAVOURS || [];

  const hasActiveFilters =
    filters.category.length > 0 ||
    filters.roastLevel.length > 0 ||
    filters.teaType.length > 0 ||
    filters.flavourProfile.length > 0 ||
    filters.drinkingPreference.length ||
    filters.minPrice ||
    filters.maxPrice ||
    filters.inStock;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <span className="font-sans text-nav font-semibold uppercase tracking-caps text-ink">
          Filters
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClear}
            className="cursor-pointer font-sans text-label uppercase tracking-caps text-muted underline underline-offset-4 hover:text-ink"
          >
            Clear
          </button>
        )}
      </div>

      <FilterGroup
        title="Category"
        options={options.CATEGORIES}
        selected={filters.category}
        onToggle={(val) => onToggleMulti("category", val)}
      />

      {hasCoffee && (
        <FilterGroup
          title="Roast Level"
          options={options.ROAST_LEVELS}
          selected={filters.roastLevel}
          onToggle={(val) => onToggleMulti("roastLevel", val)}
        />
      )}

      {hasTea && (
        <FilterGroup
          title="Tea Type"
          options={options.TEA_TYPES}
          selected={filters.teaType}
          onToggle={(val) => onToggleMulti("teaType", val)}
        />
      )}

      <FilterGroup
        title="Flavour"
        options={activeFlavours}
        selected={filters.flavourProfile}
        onToggle={(val) => onToggleMulti("flavourProfile", val)}
      />

      <FilterGroup
        title="Drinking preference"
        options={options.DRINKING_PREFERENCES}
        selected={filters.drinkingPreference}
        onToggle={(v) => onToggleMulti("drinkingPreference", v)}
      />
      <form
        key={filters.minPrice + "-" + filters.maxPrice}
        className="space-y-3 border-b border-border pb-5"
        onSubmit={(e) => {
          e.preventDefault();
          const { minPrice, maxPrice } = e.currentTarget.elements;
          if (minPrice.value && maxPrice.value && +minPrice.value > +maxPrice.value) {
            maxPrice.setCustomValidity("Maximum must be at least the minimum.");
            maxPrice.reportValidity();
            return;
          }
          onPrice({ minPrice: minPrice.value, maxPrice: maxPrice.value });
        }}
        onInput={(e) => e.currentTarget.elements.maxPrice.setCustomValidity("")}
      >
        <p className="caps">Price range (₹)</p>
        <div className="flex gap-2">
          {["minPrice", "maxPrice"].map((key, i) => (
            <input
              key={key}
              aria-label={i ? "Maximum price" : "Minimum price"}
              name={key}
              placeholder={i ? "Max" : "Min"}
              type="number"
              min="0"
              step="any"
              className="w-1/2 border border-border p-2"
              defaultValue={filters[key]}
            />
          ))}
        </div>
        <button className="caps underline underline-offset-4">Apply price</button>
      </form>
      <label className="flex cursor-pointer items-center gap-2.5 text-[0.9375rem] text-ink-soft hover:text-ink">
        <input
          type="checkbox"
          checked={filters.inStock}
          onChange={onToggleInStock}
          className="h-3.5 w-3.5 cursor-pointer accent-ink"
        />
        <span>In stock only</span>
      </label>
    </div>
  );
}
