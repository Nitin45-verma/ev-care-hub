import { useEffect, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { formatPaise } from "../../lib/format";
import {
  GENERATION_MODELS,
  PART_CATEGORIES,
  PART_CATEGORY_LABELS,
  UNIVERSAL_COMPATIBILITY,
  VEHICLE_GENERATIONS,
  VEHICLE_GENERATION_LABELS,
  VEHICLE_MODEL_LABELS,
  getCompatibilityKey,
  getPartImageUrl,
} from "../../lib/parts";
import { Button, Input, Modal, useToast } from "../ui";

function paiseToRupeeString(paise) {
  if (!Number.isFinite(paise) || paise <= 0) return "0";
  return paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2);
}

function rupeesToPaise(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100);
}

function formatSkuInput(value, { trimTrailing = false } = {}) {
  let next = String(value ?? "")
    .toUpperCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^A-Z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-+/, "");
  if (trimTrailing) {
    next = next.replace(/-+$/, "");
  }
  return next;
}

function formatSlugInput(value, { trimTrailing = false } = {}) {
  let next = String(value ?? "")
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-+/, "");
  if (trimTrailing) {
    next = next.replace(/-+$/, "");
  }
  return next;
}

function buildInitialState(part) {
  if (!part) {
    return {
      title: "",
      slug: "",
      sku: "",
      category: "BRAKE",
      compatibility: [],
      description: "",
      priceRupees: "",
      discountType: "NONE",
      discountInput: "0",
      quantity: "10",
      lowStockThreshold: "3",
      laborRupees: "0",
      isReplacementAvailable: true,
      isActive: true,
      images: [],
    };
  }

  return {
    title: part.title || "",
    slug: part.slug || "",
    sku: part.sku || "",
    category: part.category || "BRAKE",
    compatibility: Array.isArray(part.compatibility) ? [...part.compatibility] : [],
    description: part.description || "",
    priceRupees: paiseToRupeeString(part.price),
    discountType: part.discountType || "NONE",
    discountInput:
      part.discountType === "FLAT"
        ? paiseToRupeeString(part.discountValue)
        : String(part.discountValue ?? 0),
    quantity: String(part.quantity ?? 0),
    lowStockThreshold: String(part.lowStockThreshold ?? 5),
    laborRupees: paiseToRupeeString(part.laborCharge ?? 0),
    isReplacementAvailable: part.isReplacementAvailable !== false,
    isActive: part.isActive !== false,
    images: Array.isArray(part.images) ? part.images : [],
  };
}

export function PartFormModal({ isOpen, onClose, part, onSaved }) {
  const isEditing = Boolean(part?.id);
  const { toast } = useToast();

  const [form, setForm] = useState(() => buildInitialState(part));
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [deletingFileId, setDeletingFileId] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialState(part));
      setFormError("");
    }
  }, [isOpen, part]);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  // Live preview of final price
  const previewPricePaise = rupeesToPaise(form.priceRupees) ?? 0;
  let previewDiscountPaise = 0;
  if (form.discountType === "PERCENT") {
    const pct = Math.min(100, Math.max(0, Math.round(Number(form.discountInput) || 0)));
    previewDiscountPaise = Math.round((previewPricePaise * pct) / 100);
  } else if (form.discountType === "FLAT") {
    const flat = rupeesToPaise(form.discountInput) ?? 0;
    previewDiscountPaise = Math.min(previewPricePaise, flat);
  }
  const previewFinalPaise = Math.max(0, previewPricePaise - previewDiscountPaise);

  const handleMultiImageUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (files.length === 0) return;

    if (form.images.length + files.length > 10) {
      setFormError("A part can have at most 10 images.");
      return;
    }

    setIsUploading(true);
    setFormError("");
    const uploadedImages = [];

    try {
      for (const file of files) {
        const body = new FormData();
        body.append("image", file);
        const res = await api.post("/admin/upload-image", body, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        const img = res.data?.data;
        if (img?.url && img?.fileId) {
          uploadedImages.push({ url: img.url, fileId: img.fileId });
        }
      }

      if (uploadedImages.length > 0) {
        setForm((prev) => ({
          ...prev,
          images: [...prev.images, ...uploadedImages],
        }));
        toast({
          title:
            uploadedImages.length === 1
              ? "Image uploaded"
              : `${uploadedImages.length} images uploaded`,
          variant: "success",
        });
      }
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Image upload failed."));
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteImage = async (fileId) => {
    setDeletingFileId(fileId);
    setFormError("");
    try {
      await api.delete(`/admin/images/${encodeURIComponent(fileId)}`);
      setForm((prev) => ({
        ...prev,
        images: prev.images.filter((img) => img.fileId !== fileId),
      }));
      toast({
        title: "Image deleted",
        variant: "info",
      });
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Failed to delete image."));
    } finally {
      setDeletingFileId(null);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    const price = rupeesToPaise(form.priceRupees);
    const laborCharge = rupeesToPaise(form.laborRupees);
    const quantity = Number.parseInt(form.quantity, 10);
    const lowStockThreshold = Number.parseInt(form.lowStockThreshold, 10);

    const cleanSku = formatSkuInput(form.sku, { trimTrailing: true });
    const cleanSlug = formatSlugInput(form.slug, { trimTrailing: true });

    if (!form.title.trim() || form.title.trim().length < 2) {
      setFormError("Title must be at least 2 characters.");
      return;
    }
    if (!cleanSku) {
      setFormError("SKU is required (uppercase letters, numbers, hyphens).");
      return;
    }
    if (!Array.isArray(form.compatibility) || form.compatibility.length === 0) {
      setFormError("Select at least one compatible model or Universal.");
      return;
    }
    if (
      form.compatibility.includes(UNIVERSAL_COMPATIBILITY) &&
      form.compatibility.length > 1
    ) {
      setFormError("Universal cannot be combined with specific models.");
      return;
    }
    if (!form.description.trim()) {
      setFormError("Description is required.");
      return;
    }
    if (price === null || price < 0) {
      setFormError("Enter a valid non-negative price in rupees.");
      return;
    }
    if (laborCharge === null || laborCharge < 0) {
      setFormError("Enter a valid non-negative labor charge in rupees.");
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 0) {
      setFormError("Quantity must be a non-negative whole number.");
      return;
    }
    if (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0) {
      setFormError("Low-stock threshold must be a non-negative whole number.");
      return;
    }

    let discountValue = 0;
    if (form.discountType === "PERCENT") {
      const pct = Number(form.discountInput);
      if (!Number.isInteger(pct) || pct < 0 || pct > 100) {
        setFormError("Percent discount must be a whole number between 0 and 100.");
        return;
      }
      discountValue = pct;
    } else if (form.discountType === "FLAT") {
      const flat = rupeesToPaise(form.discountInput);
      if (flat === null || flat < 0 || flat > price) {
        setFormError("Flat discount (₹) cannot be negative or exceed price.");
        return;
      }
      discountValue = flat;
    }

    const payload = {
      title: form.title.trim(),
      sku: cleanSku,
      category: form.category,
      compatibility: form.compatibility,
      description: form.description.trim(),
      price,
      discountType: form.discountType,
      discountValue,
      quantity,
      lowStockThreshold,
      laborCharge,
      isReplacementAvailable: Boolean(form.isReplacementAvailable),
      isActive: Boolean(form.isActive),
      images: form.images,
    };

    if (cleanSlug) {
      payload.slug = cleanSlug;
    }

    setIsSaving(true);
    try {
      if (isEditing) {
        await api.patch(`/admin/parts/${part.id}`, payload);
        toast({ title: "Part updated", variant: "success" });
      } else {
        await api.post("/admin/parts", payload);
        toast({ title: "Part created", variant: "success" });
      }
      onSaved?.();
      onClose?.();
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Failed to save part."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !isSaving && !isUploading && onClose?.()}
      title={isEditing ? `Edit Part: ${part.title}` : "Add New Part"}
      description="Enter prices in ₹ (automatically converted to integer paise)."
      size="lg"
    >
      <form
        onSubmit={handleSubmit}
        className="max-h-[75vh] space-y-4 overflow-y-auto pr-1"
      >
        {formError ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-danger-50 px-3 py-2 text-xs font-medium text-danger-700"
          >
            {formError}
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Title"
            value={form.title}
            onChange={(e) => setField("title", e.target.value)}
            placeholder="Part title"
            required
          />
          <Input
            label="SKU"
            value={form.sku}
            onChange={(e) => setField("sku", formatSkuInput(e.target.value))}
            onBlur={() =>
              setField("sku", formatSkuInput(form.sku, { trimTrailing: true }))
            }
            placeholder="Unique SKU code"
            helperText="Uppercase letters, numbers, and hyphens (e.g. EC-TYR-002)."
            required
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">
              Category
            </label>
            <select
              value={form.category}
              onChange={(e) => setField("category", e.target.value)}
              className="h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-ink focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            >
              {PART_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {PART_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Slug (optional)"
            value={form.slug}
            onChange={(e) => setField("slug", formatSlugInput(e.target.value))}
            onBlur={() =>
              setField("slug", formatSlugInput(form.slug, { trimTrailing: true }))
            }
            placeholder="auto-generated"
            helperText="Lowercase kebab-case. Leave blank to auto-generate."
          />
        </div>

        <fieldset className="rounded-xl border border-border bg-canvas/50 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <legend className="text-sm font-medium text-ink">
              Vehicle Compatibility
            </legend>
            <label className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-semibold text-navy cursor-pointer">
              <input
                type="checkbox"
                checked={form.compatibility.includes(UNIVERSAL_COMPATIBILITY)}
                onChange={(e) => {
                  setField(
                    "compatibility",
                    e.target.checked ? [UNIVERSAL_COMPATIBILITY] : []
                  );
                }}
                className="h-4 w-4 rounded border-border-strong text-brand-600 focus:ring-brand-600"
              />
              Universal (all models)
            </label>
          </div>

          <p className="text-[11px] text-ink-muted">
            Select one or more generation + model pairs. Selecting Universal clears specific models.
          </p>

          <div className="grid gap-3 sm:grid-cols-3">
            {VEHICLE_GENERATIONS.map((gen) => {
              const isUniversal = form.compatibility.includes(UNIVERSAL_COMPATIBILITY);
              const genKeys = GENERATION_MODELS[gen].map((m) =>
                getCompatibilityKey(gen, m)
              );
              const allChecked =
                !isUniversal &&
                genKeys.every((key) => form.compatibility.includes(key));

              const toggleGenAll = (checked) => {
                const withoutGen = form.compatibility.filter(
                  (key) => key !== UNIVERSAL_COMPATIBILITY && !genKeys.includes(key)
                );
                setField(
                  "compatibility",
                  checked ? [...withoutGen, ...genKeys] : withoutGen
                );
              };

              const toggleModel = (key, checked) => {
                const base = form.compatibility.filter(
                  (item) => item !== UNIVERSAL_COMPATIBILITY && item !== key
                );
                setField("compatibility", checked ? [...base, key] : base);
              };

              return (
                <div
                  key={gen}
                  className={[
                    "rounded-lg border border-border bg-surface p-2.5 space-y-2",
                    isUniversal ? "opacity-55" : "",
                  ].join(" ")}
                >
                  <label className="flex items-center justify-between gap-2 border-b border-border/70 pb-1.5 text-xs font-semibold text-navy cursor-pointer">
                    <span>{VEHICLE_GENERATION_LABELS[gen]}</span>
                    <span className="inline-flex items-center gap-1 font-normal text-ink-muted">
                      <input
                        type="checkbox"
                        disabled={isUniversal}
                        checked={allChecked}
                        onChange={(e) => toggleGenAll(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-border-strong text-brand-600 focus:ring-brand-600"
                      />
                      All
                    </span>
                  </label>

                  <div className="space-y-1.5">
                    {GENERATION_MODELS[gen].map((modelKey) => {
                      const fullKey = getCompatibilityKey(gen, modelKey);
                      const checked =
                        !isUniversal && form.compatibility.includes(fullKey);
                      return (
                        <label
                          key={fullKey}
                          className="flex items-center gap-2 text-xs text-ink cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            disabled={isUniversal}
                            checked={checked}
                            onChange={(e) => toggleModel(fullKey, e.target.checked)}
                            className="h-3.5 w-3.5 rounded border-border-strong text-brand-600 focus:ring-brand-600"
                          />
                          {VEHICLE_MODEL_LABELS[modelKey]}
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </fieldset>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-ink">
            Description
          </label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setField("description", e.target.value)}
            placeholder="Compatible models and part specifications..."
            required
            className="w-full rounded-lg border border-border-strong bg-surface p-3 text-sm text-ink placeholder:text-ink-subtle focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
          />
        </div>

        {/* Pricing in Rupees */}
        <div className="rounded-xl border border-border bg-surface-muted/50 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Pricing &amp; Discount (in ₹)
            </span>
            <span className="text-xs font-medium text-ink">
              Final Price:{" "}
              <strong className="text-brand-700">
                {formatPaise(previewFinalPaise)}
              </strong>{" "}
              <span className="text-ink-subtle">
                ({previewFinalPaise} paise)
              </span>
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Base Price (₹)"
              type="number"
              step="0.01"
              min="0"
              value={form.priceRupees}
              onChange={(e) => setField("priceRupees", e.target.value)}
              placeholder="0"
              required
            />

            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink">
                Discount Type
              </label>
              <select
                value={form.discountType}
                onChange={(e) => {
                  const nextType = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    discountType: nextType,
                    discountInput: nextType === "NONE" ? "0" : prev.discountInput,
                  }));
                }}
                className="h-10 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-ink focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
              >
                <option value="NONE">None</option>
                <option value="PERCENT">Percent (%)</option>
                <option value="FLAT">Flat (₹)</option>
              </select>
            </div>

            <Input
              label={
                form.discountType === "PERCENT"
                  ? "Discount (%)"
                  : form.discountType === "FLAT"
                    ? "Discount (₹)"
                    : "Discount"
              }
              type="number"
              step={form.discountType === "FLAT" ? "0.01" : "1"}
              min="0"
              max={form.discountType === "PERCENT" ? "100" : undefined}
              disabled={form.discountType === "NONE"}
              value={form.discountInput}
              onChange={(e) => setField("discountInput", e.target.value)}
            />
          </div>
        </div>

        {/* Stock & Labor */}
        <div className="grid gap-3 sm:grid-cols-3">
          <Input
            label="Stock Quantity"
            type="number"
            min="0"
            step="1"
            value={form.quantity}
            onChange={(e) => setField("quantity", e.target.value)}
            required
          />
          <Input
            label="Low-Stock Threshold"
            type="number"
            min="0"
            step="1"
            value={form.lowStockThreshold}
            onChange={(e) => setField("lowStockThreshold", e.target.value)}
            required
          />
          <Input
            label="Labor Charge (₹)"
            type="number"
            min="0"
            step="0.01"
            value={form.laborRupees}
            onChange={(e) => setField("laborRupees", e.target.value)}
            required
          />
        </div>

        {/* Toggles */}
        <div className="flex flex-wrap gap-5 pt-1">
          <label className="inline-flex items-center gap-2 text-sm text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={form.isReplacementAvailable}
              onChange={(e) =>
                setField("isReplacementAvailable", e.target.checked)
              }
              className="h-4 w-4 rounded border-border-strong text-brand-600 focus:ring-brand-600"
            />
            <span>Available for Replace at Center</span>
          </label>

          <label className="inline-flex items-center gap-2 text-sm text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setField("isActive", e.target.checked)}
              className="h-4 w-4 rounded border-border-strong text-brand-600 focus:ring-brand-600"
            />
            <span>Active in Storefront</span>
          </label>
        </div>

        {/* Multi-image upload & delete */}
        <div className="space-y-2.5 border-t border-border pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-ink">
                Part Images ({form.images.length}/10)
              </p>
              <p className="text-xs text-ink-subtle">
                JPEG, PNG, WebP, GIF or AVIF up to 5 MB each
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-muted transition-colors">
              {isUploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{isUploading ? "Uploading..." : "Upload Images"}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                multiple
                disabled={isUploading || form.images.length >= 10}
                onChange={handleMultiImageUpload}
                className="sr-only"
              />
            </label>
          </div>

          {form.images.length > 0 ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {form.images.map((img) => (
                <div
                  key={img.fileId}
                  className="group relative overflow-hidden rounded-lg border border-border bg-surface-muted"
                >
                  <img
                    src={getPartImageUrl(img.url, "tr=w-300,f-auto,q-80")}
                    alt="Part preview"
                    className="h-24 w-full object-cover"
                  />
                  <button
                    type="button"
                    disabled={deletingFileId === img.fileId}
                    onClick={() => handleDeleteImage(img.fileId)}
                    aria-label="Delete image"
                    className="absolute right-1.5 top-1.5 inline-flex h-7 w-7 items-center justify-center rounded-md bg-surface/90 text-danger-600 shadow hover:bg-danger-50 cursor-pointer disabled:opacity-50"
                  >
                    {deletingFileId === img.fileId ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={isSaving || isUploading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={isSaving}
            disabled={isUploading}
          >
            {isEditing ? "Save Changes" : "Create Part"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
