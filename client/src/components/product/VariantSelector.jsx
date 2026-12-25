import { formatCurrency } from "../../utils/formatCurrency.js";
export default function VariantSelector({ variants, selectedId, onSelect }) {
  return (
    <fieldset>
      <legend className="caps mb-3">Pack size</legend>
      <div className="flex flex-wrap gap-2">
        {variants.map((v) => (
          <button
            type="button"
            key={v._id}
            aria-pressed={selectedId === v._id}
            disabled={!v.stock}
            onClick={() => onSelect(v._id)}
            className="border border-border px-4 py-3 hover:border-ink aria-pressed:bg-mist disabled:line-through disabled:bg-surface"
          >
            {v.label} · {formatCurrency(v.price)}
            {!v.stock && " · Sold out"}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
