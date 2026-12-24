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
