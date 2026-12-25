import { useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../../hooks/useCart.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { formatCurrency } from "../../utils/formatCurrency.js";
import VariantSelector from "./VariantSelector.jsx";
import ProductImage from "./ProductImage.jsx";
import Badge from "../ui/Badge.jsx";
import Button from "../ui/Button.jsx";
import Stepper from "../ui/Stepper.jsx";

const factLabels = {
  origin: "Origin",
  altitude: "Altitude",
  brewTemp: "Brew temperature",
  steepTime: "Steep time",
  caffeine: "Caffeine",
};

export default function ProductPurchase({ product, onClose }) {
  const [selected, setSelected] = useState();
  const [index, setIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const { busy, addItem } = useCart();
  const { isLoading } = useAuth();
  const { variants, name, category, description, images } = product;
  const notes = product.tastingNotes || [];
  const facts = Object.keys(factLabels).filter((k) => product.quickFacts?.[k]);
  const variant =
    variants.find((v) => v._id === selected && v.stock) ||
    variants.find((v) => v.stock) ||
    variants[0];
  const stock = variant?.stock || 0;
  const quantity = Math.min(qty, stock);
  const Heading = onClose ? "h2" : "h1";
  return (
    <div className="grid items-start gap-6 md:grid-cols-2 md:gap-12 lg:gap-16">
      <div className="flex min-w-0 flex-col-reverse gap-3 lg:flex-row">
        {!onClose && images?.length > 1 && (
          <div className="flex flex-wrap gap-2 lg:w-16 lg:flex-col">
            {images.map((src, i) => (
              <button
                key={i}
                className="relative h-20 w-16 border border-border aria-pressed:border-ink"
                aria-pressed={index === i}
                aria-label={`Image ${i + 1}`}
                onClick={() => setIndex(i)}
              >
                <ProductImage product={product} index={i} mini />
              </button>
            ))}
          </div>
        )}
        <div
          className={`relative aspect-[3/4] w-full min-w-0 self-start overflow-hidden border border-border lg:flex-1 ${onClose ? "mx-auto max-w-40 md:max-w-none" : ""}`}
        >
          <ProductImage product={product} index={index} primary />
        </div>
      </div>
      <div className="min-w-0 space-y-5 md:space-y-7">
        <p className="caps text-muted">
          {category} · {category === "coffee" ? product.roastLevel + " roast" : product.teaType}
        </p>
        <Heading className="text-display wrap-anywhere md:text-display-lg lg:text-5xl">
          {name}
        </Heading>
        <p className="text-2xl font-medium md:text-3xl">
          {formatCurrency(variant?.price ?? product.basePrice)}
        </p>
        {!onClose && (
          <>
            <div className="flex flex-wrap gap-2">
              {[...(product.drinkingPreference || []), ...(product.flavourProfile || [])].map(
                (tag) => (
                  <Badge key={tag}>{tag}</Badge>
                ),
              )}
            </div>
            {description && (
              <p className="whitespace-pre-line text-lg leading-relaxed text-ink-soft">
                {description}
              </p>
            )}
          </>
        )}
        <VariantSelector
          variants={variants}
          selectedId={variant?._id}
          onSelect={(id) => {
            setSelected(id);
            setQty(1);
          }}
        />
        <p aria-live="polite" className={stock <= 5 ? "text-sold-out" : "text-muted"}>
          {!stock ? "Sold out" : stock <= 5 ? `Only ${stock} left` : "In stock"}
        </p>
        <div className="flex flex-wrap gap-0">
          {stock > 0 && <Stepper value={quantity} max={stock} onChange={setQty} />}
          <Button
            className="min-h-13 flex-1 whitespace-nowrap"
            disabled={!stock || busy || isLoading}
            onClick={() =>
              addItem({ productId: product._id, variantId: variant._id, quantity }, onClose)
            }
          >
            {stock ? "Add to Cart" : "Sold Out"}
          </Button>
        </div>
        {onClose && (
          <Link
            className="caps inline-block underline underline-offset-4"
            to={`/products/${product.slug}`}
            onClick={onClose}
          >
            View Full Details
          </Link>
        )}
        {!onClose && (notes.length > 0 || facts.length > 0) && (
          <div className="space-y-6 border-t border-border pt-7">
            {notes.length > 0 && (
              <div>
                <h2 className="caps text-muted">Tasting notes</h2>
                <p className="mt-2 font-display text-xl italic capitalize text-ink">
                  {notes.join(" · ")}
                </p>
              </div>
            )}
            {facts.length > 0 && (
              <dl className="divide-y divide-border border-y border-border text-[0.9375rem]">
                {facts.map((key) => (
                  <div key={key} className="flex items-baseline justify-between gap-6 py-3">
                    <dt className="shrink-0 text-muted">{factLabels[key]}</dt>
                    <dd className="text-right font-medium wrap-anywhere text-ink">
                      {product.quickFacts[key]}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
