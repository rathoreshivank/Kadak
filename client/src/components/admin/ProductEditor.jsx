import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getProductOptions, getProductBySlug } from "../../api/products.js";
import Input from "../ui/Input.jsx";
import Button from "../ui/Button.jsx";
import ErrorMessage from "../ui/ErrorMessage.jsx";
import Skeleton from "../ui/Skeleton.jsx";
import ProductImagesField from "./ProductImagesField.jsx";

function Checkboxes({ name, title, values, selected = [] }) {
  return (
    <fieldset className="sm:col-span-2">
      <legend className="caps mb-3">{title}</legend>
      <div className="flex flex-wrap gap-5">
        {values.map((value) => (
          <label key={value}>
            <input
              type="checkbox"
              className="mr-2 accent-ink"
              name={name}
              value={value}
              defaultChecked={selected.includes(value)}
            />
            {value}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
const facts = {
  origin: "Origin",
  altitude: "Altitude",
  brewTemp: "Brew temperature",
  steepTime: "Steep time",
};
function Fields({ product, options, save, pending }) {
  const [category, setCategory] = useState(product.category || "coffee");
  const [images, setImages] = useState(() => product.images || []);
  const [urlDraft, setUrlDraft] = useState("");
  const [uploading, setUploading] = useState(false);
  const [variants, setVariants] = useState(
    () => product.variants?.map((v) => ({ ...v, key: v._id })) || [{ key: "first" }],
  );
  const [message, setMessage] = useState("");
  const coffee = category === "coffee";
  function submit(e) {
    e.preventDefault();
    if (uploading) return;
    setMessage("");
    const data = new FormData(e.currentTarget);
    const read = (name) => data.get(name)?.trim();
    const quickFacts = Object.fromEntries(Object.keys(facts).map((k) => [k, read(k)]));
    if (read("caffeine")) quickFacts.caffeine = read("caffeine");
    const finalImages = [...images];
    const draft = urlDraft.trim();
    if (draft) {
      if (!/^https?:\/\//i.test(draft) || !URL.canParse(draft))
        return setMessage("Use complete HTTP or HTTPS image URLs.");
      if (!finalImages.includes(draft)) finalImages.push(draft);
    }
    const rows = variants.map(({ _id, key }) => ({
      ...(_id ? { _id } : {}),
      label: read("label-" + key),
      price: Number(read("price-" + key)),
      stock: Number(read("stock-" + key)),
    }));
    if (!read("name") || rows.some((v) => !v.label))
      return setMessage("Enter a product name and all pack labels.");
    const slug = read("slug");
    if (
      (slug || read("name"))
        .toLowerCase()
        .replace(/['’]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") === "options"
    )
      return setMessage("Choose a different slug. Options is reserved.");
    save({
      name: read("name"),
      ...(slug ? { slug } : {}),
      description: read("description"),
      images: finalImages,
      category,
      roastLevel: coffee ? read("type") : null,
      teaType: coffee ? null : read("type"),
      flavourProfile: data.getAll("flavourProfile"),
      drinkingPreference: data.getAll("drinkingPreference"),
      tastingNotes: read("tastingNotes")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      quickFacts,
      variants: rows,
    });
  }
  function field(name, label, value, required = false) {
    return (
      <label key={name}>
        <span className="caps mb-2 block">{label}</span>
        <Input name={name} required={required} defaultValue={value} />
      </label>
    );
  }
  return (
    <form onSubmit={submit}>
      <fieldset disabled={pending} className="grid gap-5 sm:grid-cols-2">
        {field("name", "Name", product.name, true)}
        {field("slug", "Slug (automatic on create)", product.slug)}
        <label className="sm:col-span-2">
          <span className="caps block">Description</span>
          <textarea className="mt-2 w-full" name="description" defaultValue={product.description} />
        </label>
        <ProductImagesField
          images={images}
          onChange={setImages}
          urlDraft={urlDraft}
          onUrlDraftChange={setUrlDraft}
          uploading={uploading}
          onUploadingChange={setUploading}
          disabled={pending}
        />
        <label>
          <span className="caps block">Category</span>
          <select
            className="mt-2 w-full"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {options.CATEGORIES.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="caps block">{coffee ? "Roast level" : "Tea type"}</span>
          <select
            key={category}
            required
            className="mt-2 w-full"
            name="type"
            defaultValue={(coffee ? product.roastLevel : product.teaType) || ""}
          >
            <option value="">Choose</option>
            {(coffee ? options.ROAST_LEVELS : options.TEA_TYPES).map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <Checkboxes
          name="drinkingPreference"
          title="Drinking preference"
          values={options.DRINKING_PREFERENCES}
          selected={product.drinkingPreference}
        />
        <Checkboxes
          name="flavourProfile"
          title="Flavour profile"
          values={options.FLAVOURS_BY_CATEGORY[category]}
          selected={product.flavourProfile}
        />
        {field("tastingNotes", "Tasting notes (comma-separated)", product.tastingNotes?.join(", "))}
        <label>
          <span className="caps block">Caffeine</span>
          <select
            name="caffeine"
            defaultValue={product.quickFacts?.caffeine || ""}
            className="mt-2 w-full"
          >
            <option value="">Unspecified</option>
            {options.CAFFEINE_LEVELS.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        {Object.entries(facts).map(([key, title]) => field(key, title, product.quickFacts?.[key]))}
        <div className="space-y-4 border-t border-border pt-5 sm:col-span-2">
          <h3 className="text-3xl">Pack sizes</h3>
          {variants.map(({ key, label, stock, price }, i) => (
            <fieldset className="grid grid-cols-2 items-end gap-3 sm:grid-cols-4" key={key}>
              <legend className="sr-only">Pack {i + 1}</legend>
              {field("label-" + key, "Label", label, true)}
              <label>
                <span className="caps">Price (₹)</span>
                <Input
                  required
                  min="0"
                  step="0.01"
                  type="number"
                  name={"price-" + key}
                  defaultValue={price}
                />
              </label>
              <label>
                <span className="caps">Stock</span>
                <Input
                  required
                  min="0"
                  step="1"
                  type="number"
                  name={"stock-" + key}
                  defaultValue={stock ?? 0}
                />
              </label>
              <button
                type="button"
                className="caps py-3 text-sold-out"
                disabled={variants.length === 1}
                onClick={() => setVariants(variants.filter((v) => v.key !== key))}
              >
                Remove
              </button>
            </fieldset>
          ))}
          <button
            type="button"
            className="caps underline"
            onClick={() => setVariants([...variants, { key: crypto.randomUUID() }])}
          >
            Add pack size
          </button>
          <p className="text-sm text-muted">
            Removing a pack also removes it from shoppers’ carts. Set stock to zero to keep it
            listed.
          </p>
          {message && <ErrorMessage message={message} />}
          <Button type="submit" disabled={pending || uploading}>
            {uploading ? "Uploading images…" : pending ? "Saving…" : "Save product"}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}

export default function ProductEditor({ slug, ...props }) {
  const options = useQuery({
    queryKey: ["productOptions"],
    queryFn: getProductOptions,
    staleTime: 300000,
  });
  const detail = useQuery({
    queryKey: ["product", slug],
    queryFn: () => getProductBySlug(slug),
    enabled: !!slug,
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
  const error = options.error || detail.error;
  if (error) return <ErrorMessage message={error.message} />;
  if (slug && detail.data && !detail.data.variants)
    return <ErrorMessage message="Product details unavailable." />;
  if (!options.data || (slug && (!detail.data || !detail.isFetchedAfterMount)))
    return <Skeleton columns={2} />;
  return <Fields product={detail.data || {}} options={options.data} {...props} />;
}
