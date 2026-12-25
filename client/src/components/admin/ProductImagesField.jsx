import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Upload, X } from "lucide-react";
import { uploadProductImage } from "../../api/products.js";
import { optimizeImage } from "../../utils/optimizeImage.js";
import Input from "../ui/Input.jsx";
import ErrorMessage from "../ui/ErrorMessage.jsx";

function isValidHttpUrl(value) {
  return /^https?:\/\//i.test(value) && URL.canParse(value);
}

export default function ProductImagesField({
  images,
  onChange,
  urlDraft,
  onUrlDraftChange,
  uploading,
  onUploadingChange,
  disabled = false,
}) {
  const fileInputRef = useRef(null);
  const abortRef = useRef(null);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState("");

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  async function handleFilesChange(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    setError("");
    onUploadingChange(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      for (let i = 0; i < files.length; i += 1) {
        if (controller.signal.aborted) return;
        setProgress(`Uploading ${i + 1} of ${files.length}…`);
        const secureUrl = await uploadProductImage(files[i], {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        onChange((prev) => (prev.includes(secureUrl) ? prev : [...prev, secureUrl]));
      }
    } catch (err) {
      if (err?.name === "AbortError" || controller.signal.aborted) return;
      setError(err?.message || "Image upload failed.");
    } finally {
      if (!controller.signal.aborted) {
        setProgress("");
        onUploadingChange(false);
        abortRef.current = null;
      }
    }
  }

  function moveImage(index, delta) {
    const target = index + delta;
    if (target < 0 || target >= images.length) return;
    onChange((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function removeImage(index) {
    onChange((prev) => prev.filter((_, i) => i !== index));
  }

  function handleAddUrl() {
    const trimmed = urlDraft.trim();
    if (!trimmed) return;
    if (!isValidHttpUrl(trimmed)) {
      setError("Use complete HTTP or HTTPS image URLs.");
      return;
    }
    setError("");
    onChange((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    onUrlDraftChange("");
  }

  const busy = disabled || uploading;

  return (
    <div className="space-y-4 sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="caps block">Product images</span>
        <div className="flex items-center gap-3">
          {progress && (
            <span className="text-label uppercase tracking-caps text-muted" aria-live="polite">
              {progress}
            </span>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            className="hidden"
            onChange={handleFilesChange}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-none border border-ink bg-surface px-4 py-2 font-sans text-label font-medium uppercase tracking-caps text-ink hover:bg-bg-warm"
          >
            <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
            Upload photos
          </button>
        </div>
      </div>

      {images.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {images.map((src, i) => (
            <div
              key={`${src}-${i}`}
              className="w-28 rounded-none border border-border bg-surface"
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-bg-linen">
                <img
                  src={optimizeImage(src, 240)}
                  alt={`Product image ${i + 1}`}
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                {i === 0 && (
                  <span className="caps absolute bottom-0 left-0 bg-mist px-1.5 py-0.5 text-[10px] text-ink">
                    Primary
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 divide-x divide-border border-t border-border">
                <button
                  type="button"
                  disabled={busy || i === 0}
                  aria-label="Move image left"
                  onClick={() => moveImage(i, -1)}
                  className="flex h-8 items-center justify-center text-ink hover:bg-bg-subtle"
                >
                  <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  disabled={busy || i === images.length - 1}
                  aria-label="Move image right"
                  onClick={() => moveImage(i, 1)}
                  className="flex h-8 items-center justify-center text-ink hover:bg-bg-subtle"
                >
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  aria-label={`Remove image ${i + 1}`}
                  onClick={() => removeImage(i)}
                  className="flex h-8 items-center justify-center text-sold-out hover:bg-bg-subtle"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <Input
          type="url"
          value={urlDraft}
          disabled={busy}
          aria-label="Add image URL"
          placeholder="Or paste an https:// image URL"
          onChange={(e) => {
            onUrlDraftChange(e.target.value);
            if (error) setError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAddUrl();
            }
          }}
        />
        <button
          type="button"
          disabled={busy || !urlDraft.trim()}
          onClick={handleAddUrl}
          className="shrink-0 rounded-none border border-border bg-surface px-4 py-2 font-sans text-label font-medium uppercase tracking-caps text-ink hover:border-ink"
        >
          Add URL
        </button>
      </div>

      <p className="text-xs text-muted">
        JPG, PNG, WebP, or AVIF up to 5 MB each. The first image is used as the primary photo.
      </p>

      {error && <ErrorMessage message={error} />}
    </div>
  );
}
