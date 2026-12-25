import { Minus, Plus } from "lucide-react";
export default function Stepper({ value, min = 1, max, onChange }) {
  return (
    <div className="inline-flex items-center border border-border">
      <button
        type="button"
        className="p-3"
        aria-label="Decrease quantity"
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        <Minus size={16} strokeWidth={1.5} />
      </button>
      <output className="min-w-6 text-center">{value}</output>
      <button
        type="button"
        className="p-3"
        title={value >= max ? "Max stock" : undefined}
        aria-label="Increase quantity"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        <Plus size={16} strokeWidth={1.5} />
      </button>
    </div>
  );
}
