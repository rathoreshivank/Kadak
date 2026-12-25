import ProductImage from "./product/ProductImage.jsx";
import { formatCurrency } from "../utils/formatCurrency.js";
export default function OrderItems({ items, total }) {
  return (
    <>
      <ul className="divide-y divide-border">
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-4 py-4">
            <div className="relative h-20 w-16 shrink-0">
              <ProductImage product={item} mini />
            </div>
            <div className="min-w-0 flex-1 wrap-anywhere">
              {item.name}
              <p className="text-sm text-muted">
                {item.variantLabel} · {formatCurrency(item.price)} × {item.quantity}
              </p>
            </div>
            <span>{formatCurrency(item.price * item.quantity)}</span>
          </li>
        ))}
      </ul>
      <p className="flex items-center justify-between border-t border-border py-5">
        <span className="caps">Total</span>
        <span className="text-title">{formatCurrency(total)}</span>
      </p>
    </>
  );
}
