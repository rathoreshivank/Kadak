import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import ProductImage from "../product/ProductImage.jsx";
import Stepper from "../ui/Stepper.jsx";
import { formatCurrency } from "../../utils/formatCurrency.js";

export default function CartItemRow({ item, closeCart, cart }) {
  const { _id, name, variantLabel, price, quantity, stock, lineTotal, slug } = item;
  return (
    <li className="flex gap-5 border-b border-border py-7">
      <div className="relative h-20 w-16 shrink-0">
        <ProductImage product={item} mini />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/products/${slug}`}
            onClick={closeCart}
            className="text-lg wrap-anywhere hover:underline"
          >
            {name}
          </Link>
          <button
            aria-label={`Remove ${name} ${variantLabel}`}
            onClick={() => cart.removeItem(_id)}
          >
            <Trash2 size={17} strokeWidth={1.5} />
          </button>
        </div>
        <p className="mt-1 text-sm text-muted">
          {variantLabel} · {formatCurrency(price)} each
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <Stepper
            value={quantity}
            min={0}
            max={stock}
            onChange={(qty) => cart.updateItem(_id, Math.min(stock, qty))}
          />
          <span>{formatCurrency(lineTotal)}</span>
        </div>
        {quantity >= stock && (
          <p className="mt-2 text-sm text-sold-out">
            {!stock
              ? "Sold out. Remove to continue."
              : quantity > stock
                ? `Only ${stock} left. Reduce quantity to continue.`
                : "Max stock"}
          </p>
        )}
      </div>
    </li>
  );
}
