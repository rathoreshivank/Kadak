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
  const raw = product.images?.[index] || product.image;
  const src = optimizeImage(raw, mini ? 160 : primary ? 1100 : 540);
  const isCloudinary = Boolean(raw?.includes("res.cloudinary.com") && raw?.includes("/upload/"));
  const srcSet = !isCloudinary || mini
    ? undefined
    : (primary ? [640, 960, 1100] : [360, 540, 720])
        .map((w) => `${optimizeImage(raw, w)} ${w}w`)
        .join(", ");
  const sizes = !srcSet
    ? undefined
    : primary
      ? "(min-width: 1024px) 520px, (min-width: 768px) 46vw, 94vw"
      : "(min-width: 1024px) 280px, (min-width: 768px) 30vw, 46vw";

  if (src && failed !== src)
    return (
      <img
        className="absolute inset-0 size-full object-cover"
        alt={product.name}
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        loading={primary ? undefined : "lazy"}
        fetchPriority={primary ? "high" : undefined}
        decoding="async"
        onError={() => setFailed(src)}
      />
    );
  if (mini)
    return (
      <div aria-hidden="true" className="absolute inset-0 grid place-items-center bg-bg-linen">
        <span className="font-display text-2xl italic">{product.name[0]}</span>
      </div>
    );
  // Placeholder until a real photo is uploaded: illustration + type label only
  const tea = product.category === "tea";
  const type = tea ? product.teaType : product.roastLevel && product.roastLevel + " roast";
  const tile = illustration(product);
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden bg-bg-linen text-center [container-type:inline-size]"
    >
      <div
        className={`relative aspect-square shrink-0 overflow-hidden mix-blend-multiply ${primary ? "w-[46%]" : "w-[62%]"}`}
      >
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
      <span className="caps mt-[5%] text-[clamp(9px,3.2cqw,13px)] text-muted">
        {type || product.category}
      </span>
      {primary && (
        <>
          <span className="mt-[4%] line-clamp-2 px-[6%] text-balance font-display text-[clamp(18px,8cqw,48px)] font-medium leading-[1.05]">
            {product.name}
          </span>
          {product.quickFacts?.origin && (
            <span className="mt-[3%] max-w-[90%] truncate font-display text-[clamp(13px,4.6cqw,24px)] italic text-muted">
              {product.quickFacts.origin}
            </span>
          )}
        </>
      )}
    </div>
  );
}
