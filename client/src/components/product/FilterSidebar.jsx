import { useId, useState } from "react";
import { Check, ChevronDown, SlidersHorizontal } from "lucide-react";

// Collapsible filter section with a bold heading, selection count and chevron
function Group({ title, count = 0, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen || count > 0);
  const id = useId();
  return (
    <div className="border-b border-border py-4">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className="group flex w-full items-center justify-between gap-3 text-left"
      >
        <span className="flex items-center gap-2 font-sans text-[13.5px] font-bold uppercase tracking-[0.08em] text-ink">
          {title}
          {count > 0 && (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1.5 text-[10px] font-semibold tracking-normal text-surface">
              {count}
            </span>
          )}
        </span>
        <ChevronDown
          size={16}
          strokeWidth={1.75}
          className={`text-muted transition-transform duration-200 group-hover:text-ink ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div id={id} className="mt-3">
          {children}
        </div>
      )}
    </div>
  );
}

function Option({ label, checked, onChange }) {
  return (
    <label
      className={`group flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 text-[14px] transition-colors hover:bg-bg-subtle ${
        checked ? "font-bold text-ink" : "font-medium text-ink-soft"
      }`}
    >
      <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
      <span
        className={`grid h-4 w-4 shrink-0 place-items-center border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-mist-deep ${
          checked ? "border-ink bg-ink text-surface" : "border-ink/30 bg-surface group-hover:border-ink/70"
        }`}
      >
        {checked && <Check size={12} strokeWidth={2.5} />}
      </span>
      <span className="capitalize">{label}</span>
    </label>
  );
}

function OptionList({ options, selected, onToggle }) {
  return (
    <div className="-mx-2 flex flex-col">
      {options.map((option) => (
        <Option
          key={option}
          label={option}
          checked={selected.includes(option)}
          onChange={() => onToggle(option)}
        />
      ))}
    </div>
  );
}

// Filter sidebar backed by GET /api/products/options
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

  const priceCount = (filters.minPrice ? 1 : 0) + (filters.maxPrice ? 1 : 0);
  const hasActiveFilters =
    filters.category.length > 0 ||
    filters.roastLevel.length > 0 ||
    filters.teaType.length > 0 ||
    filters.flavourProfile.length > 0 ||
    filters.drinkingPreference.length > 0 ||
    priceCount > 0 ||
    filters.inStock;

  return (
    <div>
      <div className="flex items-center justify-between border-b border-ink pb-3">
        <span className="flex items-center gap-2 font-sans text-[14px] font-extrabold uppercase tracking-[0.09em] text-ink">
          <SlidersHorizontal size={16} strokeWidth={2} />
          Filters
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClear}
            className="text-xs font-medium text-muted underline underline-offset-4 hover:text-ink"
          >
            Clear all
          </button>
        )}
      </div>

      <Group title="Category" count={filters.category.length}>
        <OptionList
          options={options.CATEGORIES}
          selected={filters.category}
          onToggle={(value) => onToggleMulti("category", value)}
        />
      </Group>

      {hasCoffee && (
        <Group title="Roast level" count={filters.roastLevel.length}>
          <OptionList
            options={options.ROAST_LEVELS}
            selected={filters.roastLevel}
            onToggle={(value) => onToggleMulti("roastLevel", value)}
          />
        </Group>
      )}

      {hasTea && (
        <Group title="Tea type" count={filters.teaType.length}>
          <OptionList
            options={options.TEA_TYPES}
            selected={filters.teaType}
            onToggle={(value) => onToggleMulti("teaType", value)}
          />
        </Group>
      )}

      <Group title="Flavour" count={filters.flavourProfile.length}>
        <OptionList
          options={activeFlavours}
          selected={filters.flavourProfile}
          onToggle={(value) => onToggleMulti("flavourProfile", value)}
        />
      </Group>

      <Group
        title="Drinking preference"
        count={filters.drinkingPreference.length}
        defaultOpen={false}
      >
        <OptionList
          options={options.DRINKING_PREFERENCES}
          selected={filters.drinkingPreference}
          onToggle={(value) => onToggleMulti("drinkingPreference", value)}
        />
      </Group>

      <Group title="Price" count={priceCount} defaultOpen={false}>
        <form
          key={filters.minPrice + "-" + filters.maxPrice}
          className="space-y-3"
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
          <div className="flex items-center gap-2">
            {["minPrice", "maxPrice"].map((key, i) => (
              <label key={key} className="relative w-1/2">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted">
                  ₹
                </span>
                <input
                  aria-label={i ? "Maximum price" : "Minimum price"}
                  name={key}
                  placeholder={i ? "Max" : "Min"}
                  type="number"
                  min="0"
                  step="any"
                  defaultValue={filters[key]}
                  className="h-10 w-full rounded-md border border-border bg-surface pr-2 pl-7 text-sm outline-none focus:border-ink"
                />
              </label>
            ))}
          </div>
          <button
            type="submit"
            className="h-9 w-full rounded-md border border-ink text-xs font-semibold uppercase tracking-caps text-ink transition-colors hover:bg-ink hover:text-surface"
          >
            Apply price
          </button>
        </form>
      </Group>

      <label className="flex cursor-pointer items-center justify-between gap-3 py-4">
        <span className="font-sans text-[13.5px] font-bold uppercase tracking-[0.08em] text-ink">
          In stock only
        </span>
        <input
          type="checkbox"
          checked={filters.inStock}
          onChange={onToggleInStock}
          className="peer sr-only"
        />
        <span className="relative h-5 w-9 shrink-0 rounded-full bg-border transition-colors after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:rounded-full after:bg-surface after:transition-transform peer-checked:bg-ink peer-checked:after:translate-x-4 peer-focus-visible:ring-2 peer-focus-visible:ring-mist-deep" />
      </label>
    </div>
  );
}
