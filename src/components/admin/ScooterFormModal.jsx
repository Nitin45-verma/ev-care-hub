import { useEffect, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import {
  SCOOTER_AVAILABILITY,
  SCOOTER_AVAILABILITY_LABELS,
  getScooterImageUrl,
} from "../../lib/scooters";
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

function buildInitialState(scooter) {
  if (!scooter) {
    return {
      name: "",
      slug: "",
      brand: "",
      priceRupees: "",
      coloursText: "",
      rangeKm: "",
      topSpeed: "",
      chargingHours: "",
      battery: "",
      description: "",
      availability: "IN_STOCK",
      isActive: true,
      images: [],
    };
  }

  return {
    name: scooter.name || "",
    slug: scooter.slug || "",
    brand: scooter.brand || "",
    priceRupees: paiseToRupeeString(scooter.price),
    coloursText: Array.isArray(scooter.colours) ? scooter.colours.join(", ") : "",
    rangeKm: String(scooter.rangeKm ?? ""),
    topSpeed: String(scooter.topSpeed ?? ""),
    chargingHours: String(scooter.chargingHours ?? ""),
    battery: scooter.battery || "",
    description: scooter.description || "",
    availability: scooter.availability || "IN_STOCK",
    isActive: scooter.isActive !== false,
    images: Array.isArray(scooter.images) ? scooter.images : [],
  };
}

export function ScooterFormModal({ isOpen, onClose, scooter, onSaved }) {
  const isEditing = Boolean(scooter?.id || scooter?._id);
  const scooterId = scooter?.id || scooter?._id;
  const { toast } = useToast();

  const [form, setForm] = useState(() => buildInitialState(scooter));
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [deletingFileId, setDeletingFileId] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialState(scooter));
      setFormError("");
    }
  }, [isOpen, scooter]);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (form.images.length >= 10) {
      setFormError("Maximum 10 images allowed per scooter.");
      return;
    }

    setIsUploading(true);
    setFormError("");
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await api.post("/admin/upload-image", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const uploaded = res.data?.data;
      if (uploaded?.url && uploaded?.fileId) {
        setForm((prev) => ({
          ...prev,
          images: [
            ...prev.images,
            { url: uploaded.url, fileId: uploaded.fileId },
          ],
        }));
        toast({
          title: "Image uploaded",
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
    const rangeKm = Number.parseInt(form.rangeKm, 10);
    const topSpeed = Number.parseInt(form.topSpeed, 10);
    const chargingHours = Number(form.chargingHours);
    const cleanSlug = formatSlugInput(form.slug, { trimTrailing: true });
    const colours = form.coloursText
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);

    if (!form.name.trim() || form.name.trim().length < 2) {
      setFormError("Model name must be at least 2 characters.");
      return;
    }
    if (!form.brand.trim()) {
      setFormError("Brand is required.");
      return;
    }
    if (price === null || price < 0) {
      setFormError("Enter a valid non-negative price in rupees.");
      return;
    }
    if (!Number.isInteger(rangeKm) || rangeKm < 1 || rangeKm > 1000) {
      setFormError("Range (km) must be a whole number between 1 and 1000.");
      return;
    }
    if (!Number.isInteger(topSpeed) || topSpeed < 1 || topSpeed > 300) {
      setFormError("Top speed (km/h) must be a whole number between 1 and 300.");
      return;
    }
    if (!Number.isFinite(chargingHours) || chargingHours <= 0 || chargingHours > 48) {
      setFormError("Charging hours must be between 0.1 and 48.");
      return;
    }
    if (!form.battery.trim()) {
      setFormError("Battery specification is required.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      brand: form.brand.trim(),
      price,
      colours,
      rangeKm,
      topSpeed,
      chargingHours,
      battery: form.battery.trim(),
      description: form.description.trim(),
      images: form.images,
      availability: form.availability,
      isActive: form.isActive,
    };

    if (cleanSlug) {
      payload.slug = cleanSlug;
    }

    setIsSaving(true);
    try {
      const res = isEditing
        ? await api.patch(`/admin/scooters/${scooterId}`, payload)
        : await api.post("/admin/scooters", payload);

      const saved = res.data?.data?.scooter;
      toast({
        title: isEditing ? "Scooter updated" : "Scooter added",
        description: `${saved?.name || payload.name} saved.`,
        variant: "success",
      });
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Could not save scooter."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? "Edit Scooter" : "Add Scooter"}
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-danger-50 p-3 text-sm text-danger-700"
          >
            {formError}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Model Name"
            id="scooter-name"
            required
            value={form.name}
            onChange={(e) => setField("name", e.target.value)}
            placeholder="e.g. Ola S1 Pro"
          />
          <Input
            label="Brand"
            id="scooter-brand"
            required
            value={form.brand}
            onChange={(e) => setField("brand", e.target.value)}
            placeholder="e.g. Ola Electric"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Price (₹)"
            id="scooter-price"
            type="number"
            min="0"
            step="0.01"
            required
            value={form.priceRupees}
            onChange={(e) => setField("priceRupees", e.target.value)}
            placeholder="134999"
          />
          <div className="space-y-1.5">
            <label
              htmlFor="scooter-availability"
              className="block text-sm font-medium text-ink"
            >
              Availability
            </label>
            <select
              id="scooter-availability"
              value={form.availability}
              onChange={(e) => setField("availability", e.target.value)}
              className="h-10 w-full rounded-xl border border-border-strong bg-surface px-3 text-sm text-navy focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            >
              {SCOOTER_AVAILABILITY.map((status) => (
                <option key={status} value={status}>
                  {SCOOTER_AVAILABILITY_LABELS[status]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input
            label="Range (km)"
            id="scooter-range"
            type="number"
            min="1"
            max="1000"
            required
            value={form.rangeKm}
            onChange={(e) => setField("rangeKm", e.target.value)}
            placeholder="195"
          />
          <Input
            label="Top Speed (km/h)"
            id="scooter-speed"
            type="number"
            min="1"
            max="300"
            required
            value={form.topSpeed}
            onChange={(e) => setField("topSpeed", e.target.value)}
            placeholder="120"
          />
          <Input
            label="Charging (hours)"
            id="scooter-charging"
            type="number"
            min="0.1"
            max="48"
            step="0.1"
            required
            value={form.chargingHours}
            onChange={(e) => setField("chargingHours", e.target.value)}
            placeholder="6.5"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Battery"
            id="scooter-battery"
            required
            value={form.battery}
            onChange={(e) => setField("battery", e.target.value)}
            placeholder="4 kWh Li-ion"
          />
          <Input
            label="Colours (comma-separated)"
            id="scooter-colours"
            value={form.coloursText}
            onChange={(e) => setField("coloursText", e.target.value)}
            placeholder="Matte White, Jet Black"
          />
        </div>

        <Input
          label="Slug (optional)"
          id="scooter-slug"
          value={form.slug}
          onChange={(e) => setField("slug", formatSlugInput(e.target.value))}
          onBlur={(e) =>
            setField("slug", formatSlugInput(e.target.value, { trimTrailing: true }))
          }
          placeholder="auto-generated if left blank"
        />

        <div className="space-y-1.5">
          <label
            htmlFor="scooter-description"
            className="block text-sm font-medium text-ink"
          >
            Description
          </label>
          <textarea
            id="scooter-description"
            rows={3}
            maxLength={2000}
            value={form.description}
            onChange={(e) => setField("description", e.target.value)}
            placeholder="Key highlights, braking, motor, and showroom notes..."
            className="w-full rounded-xl border border-border-strong bg-surface p-3 text-sm text-navy placeholder:text-ink-subtle focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
          />
        </div>

        {/* Images */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium text-ink">
              Images ({form.images.length}/10)
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3 py-1.5 text-xs font-semibold text-navy hover:bg-surface-muted">
              {isUploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <ImagePlus className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
              )}
              <span>{isUploading ? "Uploading..." : "Upload Image"}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={isUploading}
                onChange={handleImageUpload}
              />
            </label>
          </div>

          {form.images.length > 0 ? (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {form.images.map((img) => (
                <div
                  key={img.fileId}
                  className="group relative overflow-hidden rounded-xl border border-border bg-surface-muted"
                >
                  <img
                    src={getScooterImageUrl(img.url, "tr=w-300,f-auto,q-80")}
                    alt="Scooter preview"
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleDeleteImage(img.fileId)}
                    disabled={deletingFileId === img.fileId}
                    aria-label="Remove image"
                    className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-navy/85 text-white hover:bg-danger-600"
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
          ) : (
            <p className="rounded-xl border border-dashed border-border-strong bg-canvas px-4 py-3 text-xs text-ink-subtle">
              No images uploaded yet. JPEG, PNG, or WebP up to 5MB.
            </p>
          )}
        </div>

        <label className="flex items-center gap-2 text-sm font-medium text-navy">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) => setField("isActive", e.target.checked)}
            className="h-4 w-4 rounded border-border-strong text-brand-600 focus:ring-brand-600"
          />
          Active on public showroom
        </label>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSaving}>
            {isEditing ? "Save Changes" : "Create Scooter"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
