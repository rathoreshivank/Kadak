import { useState } from "react";
import { optimizeImage } from "../../utils/optimizeImage.js";
// The artwork sheet has four tea prints above four coffee prints.
function illustration(product) {
  if (product.category === "tea") {
    if (/cutting/i.test(product.name)) return 1;
    if (product.teaType === "Masala Chai") return 0;
    return ["Black", "Oolong"].includes(product.teaType) ? 3 : 2;
  }
  if (/filter/i.test(product.name)) return 5;
  return { Light: 4, Medium: 7, "Medium Dark": 6, Dark: 5 }[product.roastLevel] ?? 4;
}
export default function ProductImage({ product, index = 0, mini = false, primary = false }) {
  const [failed, setFailed] = useState();
  const src = optimizeImage(
    product.images?.[index] || product.image,
    mini ? 160 : primary ? 1100 : 540,
  );
  if (src && failed !== src)
    return (
      <img
        className="absolute inset-0 size-full object-cover"
        alt={product.name}
        src={src}
        loading={primary ? undefined : "lazy"}
        fetchPriority={primary ? "high" : undefined}
        decoding="async"
        onError={() => setFailed(src)}
      />
    );
  const tea = product.category === "tea";
  const type = tea ? product.teaType : product.roastLevel && product.roastLevel + " roast";
  const tile = illustration(product);
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 flex flex-col items-center justify-center overflow-hidden bg-bg-linen text-center [container-type:inline-size] ${!primary && !mini ? "pb-9" : ""}`}
    >
      {mini ? (
        <span className="font-display text-3xl italic">{product.name[0]}</span>
      ) : (
        <>
          <span className="caps text-[clamp(9px,3.7cqw,15px)] text-muted">
            {type || product.category}
          </span>
          <div className="relative my-[5%] aspect-square w-[43%] shrink-0 overflow-hidden mix-blend-multiply">
            <img
              alt=""
              src="/brews.jpg"
              width="1774"
              height="887"
              className="absolute h-[200%] w-[400%] max-w-none"
              style={{ left: -(tile % 4) * 100 + "%", top: tile >= 4 ? "-100%" : 0 }}
              loading={primary ? undefined : "lazy"}
              fetchPriority={primary ? "high" : undefined}
              decoding="async"
            />
          </div>
          <span className="line-clamp-3 px-[5%] text-balance font-display text-[clamp(13px,10.5cqw,56px)] font-medium leading-[1.03] wrap-anywhere">
            {product.name}
          </span>
          <span className="mt-[4%] shrink-0 max-w-[90%] truncate font-display text-[clamp(12px,6cqw,28px)] italic text-muted">
            {product.quickFacts?.origin}
          </span>
        </>
      )}
    </div>
  );
}
