import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ImagePlus,
  Loader2,
  Megaphone,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { api, getApiErrorMessage } from "../lib/api";
import { getPartImageUrl } from "../lib/parts";
import { Badge, Button, Input, Skeleton, useToast } from "../components/ui";

function paiseToRupeeString(paise) {
  if (!Number.isFinite(paise) || paise <= 0) return "0";
  return paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2);
}

function rupeesToPaise(val) {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100);
}

function isValidOptionalUrl(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function mapSettingsToForm(s) {
  return {
    centerName: s?.centerName || "ElectroFix EV Care",
    phone: s?.phone || "9529948612",
    extraPhones: Array.isArray(s?.extraPhones) ? s.extraPhones : [],
    instagram: s?.instagram || "",
    mapsUrl: s?.mapsUrl || "",
    address: {
      line1: s?.address?.line1 || "",
      line2: s?.address?.line2 || "",
      city: s?.address?.city || "",
      state: s?.address?.state || "",
      postalCode: s?.address?.postalCode || "",
    },
    operatingHours: {
      days: s?.operatingHours?.days || "Monday-Saturday",
      open: s?.operatingHours?.open || "09:00",
      close: s?.operatingHours?.close || "19:00",
    },
    slotCapacity: String(s?.slotCapacity ?? 2),
    gstPercent: String(s?.gstPercent ?? 18),
    defaultLaborRupees: paiseToRupeeString(s?.defaultLaborCharge ?? 0),
    serviceDepositRupees: paiseToRupeeString(s?.serviceDepositAmount ?? 0),
    banners: Array.isArray(s?.banners)
      ? s.banners.map((b) => ({
          title: b.title || "",
          subtitle: b.subtitle || "",
          imageUrl: b.imageUrl || "",
          fileId: b.fileId || "",
          href: b.href || "",
          isActive: b.isActive !== false,
        }))
      : [],
    announcements: Array.isArray(s?.announcements)
      ? s.announcements.map((a) => ({
          title: a.title || "",
          message: a.message || "",
          href: a.href || "",
          isActive: a.isActive !== false,
        }))
      : [],
  };
}

export function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [form, setForm] = useState(null);
  const [formError, setFormError] = useState("");
  const [uploadingBannerIdx, setUploadingBannerIdx] = useState(null);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () => {
      const res = await api.get("/admin/settings");
      return res.data?.data?.settings ?? null;
    },
  });

  useEffect(() => {
    if (data && !form) {
      setForm(mapSettingsToForm(data));
    }
  }, [data, form]);

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.put("/admin/settings", payload);
      return res.data?.data?.settings;
    },
    onSuccess: (updated) => {
      setForm(mapSettingsToForm(updated));
      setFormError("");
      toast({
        title: "Settings saved",
        description: "Storefront and service center settings are now live.",
        variant: "success",
      });
      queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      queryClient.invalidateQueries({ queryKey: ["public-settings"] });
    },
    onError: (err) => {
      const msg = getApiErrorMessage(err, "Failed to save settings.");
      setFormError(msg);
      toast({
        title: "Save failed",
        description: msg,
        variant: "danger",
      });
    },
  });

  const handleBannerUpload = async (idx, file) => {
    if (!file) return;
    setUploadingBannerIdx(idx);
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
          banners: prev.banners.map((b, i) =>
            i === idx
              ? { ...b, imageUrl: uploaded.url, fileId: uploaded.fileId }
              : b
          ),
        }));
        toast({
          title: "Banner image uploaded",
          variant: "success",
        });
      }
    } catch (err) {
      toast({
        title: "Upload failed",
        description: getApiErrorMessage(err, "Could not upload banner image."),
        variant: "danger",
      });
    } finally {
      setUploadingBannerIdx(null);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form) return;
    setFormError("");

    const slotCapacity = Number(form.slotCapacity);
    const gstPercent = Number(form.gstPercent);
    const defaultLaborCharge = rupeesToPaise(form.defaultLaborRupees);
    const serviceDepositAmount = rupeesToPaise(form.serviceDepositRupees);

    if (!Number.isInteger(slotCapacity) || slotCapacity < 1) {
      setFormError("Slot capacity must be an integer >= 1.");
      return;
    }
    if (!Number.isInteger(gstPercent) || gstPercent < 0 || gstPercent > 100) {
      setFormError("GST percent must be an integer from 0 to 100.");
      return;
    }
    if (defaultLaborCharge === null || serviceDepositAmount === null) {
      setFormError("Labor charge and service deposit must be non-negative numbers.");
      return;
    }

    for (let i = 0; i < form.banners.length; i += 1) {
      const b = form.banners[i];
      if (!b.title.trim() || !b.imageUrl.trim() || !b.fileId.trim()) {
        setFormError(
          `Banner #${i + 1} requires a title, image URL, and file ID (upload an image or fill both).`
        );
        return;
      }
    }

    for (let i = 0; i < form.announcements.length; i += 1) {
      if (!form.announcements[i].title.trim()) {
        setFormError(`Announcement #${i + 1} requires a title.`);
        return;
      }
    }

    const cleanedExtraPhones = form.extraPhones
      .map((p) => String(p || "").trim())
      .filter(Boolean);
    if (cleanedExtraPhones.length > 5) {
      setFormError("At most 5 extra phone numbers are allowed.");
      return;
    }
    for (let i = 0; i < cleanedExtraPhones.length; i += 1) {
      if (!/^[6-9]\d{9}$/.test(cleanedExtraPhones[i])) {
        setFormError(
          `Extra phone #${i + 1} must be a 10-digit Indian mobile number.`
        );
        return;
      }
    }
    if (!isValidOptionalUrl(form.instagram)) {
      setFormError("Instagram link must be a valid http(s) URL.");
      return;
    }
    if (!isValidOptionalUrl(form.mapsUrl)) {
      setFormError("Google Maps URL must be a valid http(s) URL.");
      return;
    }

    saveMutation.mutate({
      centerName: form.centerName.trim(),
      phone: form.phone.trim(),
      extraPhones: cleanedExtraPhones,
      instagram: form.instagram.trim(),
      mapsUrl: form.mapsUrl.trim(),
      address: {
        line1: form.address.line1.trim(),
        line2: form.address.line2.trim(),
        city: form.address.city.trim(),
        state: form.address.state.trim(),
        postalCode: form.address.postalCode.trim(),
      },
      operatingHours: {
        days: form.operatingHours.days.trim(),
        open: form.operatingHours.open.trim(),
        close: form.operatingHours.close.trim(),
      },
      slotCapacity,
      gstPercent,
      defaultLaborCharge,
      serviceDepositAmount,
      banners: form.banners.map((b) => ({
        title: b.title.trim(),
        subtitle: b.subtitle.trim(),
        imageUrl: b.imageUrl.trim(),
        fileId: b.fileId.trim(),
        href: b.href.trim(),
        isActive: Boolean(b.isActive),
      })),
      announcements: form.announcements.map((a) => ({
        title: a.title.trim(),
        message: a.message.trim(),
        href: a.href.trim(),
        isActive: Boolean(a.isActive),
      })),
    });
  };

  if (isLoading || (!form && !isError)) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-danger-50 p-4 text-sm text-danger-700"
      >
        <span>{getApiErrorMessage(error, "Unable to load site settings.")}</span>
        <Button variant="secondary" size="sm" onClick={() => refetch()}>
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Settings CMS</h1>
          <p className="text-sm text-ink-muted">
            Manage center contact info, operating hours, slot capacity, GST,
            defaults, banners, and announcements
          </p>
        </div>
        <Button type="submit" disabled={saveMutation.isPending}>
          <Save className="h-4 w-4" aria-hidden="true" />
          {saveMutation.isPending ? "Saving..." : "Save Settings"}
        </Button>
      </div>

      {formError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-danger-50 p-4 text-sm text-danger-700"
        >
          {formError}
        </div>
      ) : null}

      {/* Center Profile & Hours */}
      <section className="rounded-xl border border-border bg-surface p-5 shadow-card space-y-4">
        <h2 className="text-base font-bold text-ink">
          Service Center &amp; Operating Hours
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="cms-center-name"
            label="Center Name"
            required
            value={form.centerName}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, centerName: e.target.value }))
            }
          />
          <Input
            id="cms-phone"
            label="Primary Phone (10-digit Indian mobile)"
            required
            value={form.phone}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, phone: e.target.value }))
            }
          />
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-ink">
              Additional Phone Numbers (optional, max 5)
            </p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={form.extraPhones.length >= 5}
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  extraPhones: [...prev.extraPhones, ""],
                }))
              }
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Phone
            </Button>
          </div>
          {form.extraPhones.length === 0 ? (
            <p className="text-xs text-ink-muted">
              No additional phone numbers added.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {form.extraPhones.map((num, idx) => (
                <div key={idx} className="flex items-end gap-2">
                  <div className="flex-1">
                    <Input
                      id={`cms-extra-phone-${idx}`}
                      label={`Extra Phone #${idx + 1}`}
                      value={num}
                      placeholder="10-digit mobile"
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          extraPhones: prev.extraPhones.map((p, i) =>
                            i === idx ? e.target.value : p
                          ),
                        }))
                      }
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        extraPhones: prev.extraPhones.filter((_, i) => i !== idx),
                      }))
                    }
                    aria-label={`Remove extra phone ${idx + 1}`}
                  >
                    <Trash2 className="h-4 w-4 text-danger-700" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="cms-instagram"
            label="Instagram URL (optional)"
            placeholder="https://www.instagram.com/electrofix_ev_care"
            value={form.instagram}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, instagram: e.target.value }))
            }
          />
          <Input
            id="cms-maps-url"
            label="Google Maps Directions URL (optional)"
            placeholder="https://maps.google.com/?q=..."
            value={form.mapsUrl}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, mapsUrl: e.target.value }))
            }
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="cms-addr-line1"
            label="Address Line 1"
            required
            value={form.address.line1}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                address: { ...prev.address, line1: e.target.value },
              }))
            }
          />
          <Input
            id="cms-addr-line2"
            label="Address Line 2 (optional)"
            value={form.address.line2}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                address: { ...prev.address, line2: e.target.value },
              }))
            }
          />
          <Input
            id="cms-addr-city"
            label="City"
            required
            value={form.address.city}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                address: { ...prev.address, city: e.target.value },
              }))
            }
          />
          <Input
            id="cms-addr-state"
            label="State"
            required
            value={form.address.state}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                address: { ...prev.address, state: e.target.value },
              }))
            }
          />
          <Input
            id="cms-addr-pin"
            label="Postal Code (6-digit PIN)"
            required
            value={form.address.postalCode}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                address: { ...prev.address, postalCode: e.target.value },
              }))
            }
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <Input
              id="cms-hours-days"
              label="Operating Days"
              required
              value={form.operatingHours.days}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  operatingHours: {
                    ...prev.operatingHours,
                    days: e.target.value,
                  },
                }))
              }
            />
          </div>
          <Input
            id="cms-hours-open"
            label="Open (HH:MM)"
            required
            value={form.operatingHours.open}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                operatingHours: {
                  ...prev.operatingHours,
                  open: e.target.value,
                },
              }))
            }
          />
          <Input
            id="cms-hours-close"
            label="Close (HH:MM)"
            required
            value={form.operatingHours.close}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                operatingHours: {
                  ...prev.operatingHours,
                  close: e.target.value,
                },
              }))
            }
          />
        </div>
      </section>

      {/* Capacity, GST, Labor & Deposit */}
      <section className="rounded-xl border border-border bg-surface p-5 shadow-card space-y-4">
        <h2 className="text-base font-bold text-ink">
          Capacity, Tax &amp; Pricing Defaults
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            id="cms-slot-capacity"
            label="Slot Capacity (bays/hour)"
            type="number"
            min="1"
            max="100"
            required
            value={form.slotCapacity}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, slotCapacity: e.target.value }))
            }
          />
          <Input
            id="cms-gst"
            label="GST (%)"
            type="number"
            min="0"
            max="100"
            required
            value={form.gstPercent}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, gstPercent: e.target.value }))
            }
          />
          <Input
            id="cms-default-labor"
            label="Default Labor Charge (₹)"
            type="number"
            min="0"
            step="0.01"
            required
            value={form.defaultLaborRupees}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                defaultLaborRupees: e.target.value,
              }))
            }
          />
          <Input
            id="cms-deposit"
            label="Service Deposit (₹)"
            type="number"
            min="0"
            step="0.01"
            required
            value={form.serviceDepositRupees}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                serviceDepositRupees: e.target.value,
              }))
            }
          />
        </div>
      </section>

      {/* Announcements CMS */}
      <section className="rounded-xl border border-border bg-surface p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-brand-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-ink">Announcements</h2>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() =>
              setForm((prev) => ({
                ...prev,
                announcements: [
                  ...prev.announcements,
                  { title: "", message: "", href: "", isActive: true },
                ],
              }))
            }
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Announcement
          </Button>
        </div>

        {form.announcements.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-ink-muted">
            No announcements configured. Add one to highlight offers or service
            notices on the homepage.
          </p>
        ) : (
          <div className="space-y-3">
            {form.announcements.map((ann, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-border bg-surface-muted/40 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={ann.isActive ? "success" : "neutral"}>
                    {ann.isActive ? "Active" : "Hidden"}
                  </Badge>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-xs font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={ann.isActive}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            announcements: prev.announcements.map((item, i) =>
                              i === idx
                                ? { ...item, isActive: e.target.checked }
                                : item
                            ),
                          }))
                        }
                      />
                      Active
                    </label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          announcements: prev.announcements.filter(
                            (_, i) => i !== idx
                          ),
                        }))
                      }
                      aria-label={`Remove announcement ${idx + 1}`}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-danger-700" />
                    </Button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Title"
                    required
                    value={ann.title}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        announcements: prev.announcements.map((item, i) =>
                          i === idx ? { ...item, title: e.target.value } : item
                        ),
                      }))
                    }
                    placeholder="e.g. Monsoon Battery Checkup Camp"
                  />
                  <Input
                    label="Link (optional, e.g. /appointments)"
                    value={ann.href}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        announcements: prev.announcements.map((item, i) =>
                          i === idx ? { ...item, href: e.target.value } : item
                        ),
                      }))
                    }
                  />
                </div>
                <Input
                  label="Message (optional)"
                  value={ann.message}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      announcements: prev.announcements.map((item, i) =>
                        i === idx ? { ...item, message: e.target.value } : item
                      ),
                    }))
                  }
                  placeholder="Short details shown below the title..."
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Banners CMS */}
      <section className="rounded-xl border border-border bg-surface p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-ink">Homepage Banners</h2>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() =>
              setForm((prev) => ({
                ...prev,
                banners: [
                  ...prev.banners,
                  {
                    title: "",
                    subtitle: "",
                    imageUrl: "",
                    fileId: "",
                    href: "/appointments",
                    isActive: true,
                  },
                ],
              }))
            }
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Banner
          </Button>
        </div>

        {form.banners.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-ink-muted">
            No banners configured. Add a banner to showcase promotions on the
            homepage.
          </p>
        ) : (
          <div className="space-y-4">
            {form.banners.map((banner, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-border bg-surface-muted/40 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant={banner.isActive ? "success" : "neutral"}>
                    {banner.isActive ? "Active" : "Hidden"}
                  </Badge>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-xs font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={banner.isActive}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            banners: prev.banners.map((item, i) =>
                              i === idx
                                ? { ...item, isActive: e.target.checked }
                                : item
                            ),
                          }))
                        }
                      />
                      Active
                    </label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          banners: prev.banners.filter((_, i) => i !== idx),
                        }))
                      }
                      aria-label={`Remove banner ${idx + 1}`}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-danger-700" />
                    </Button>
                  </div>
                </div>

                {banner.imageUrl ? (
                  <img
                    src={getPartImageUrl(banner.imageUrl, "tr=w-800,f-auto,q-80")}
                    alt={banner.title || "Banner preview"}
                    className="h-32 w-full rounded-lg border border-border object-cover"
                  />
                ) : null}

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted">
                    {uploadingBannerIdx === idx ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="h-3.5 w-3.5" />
                    )}
                    {uploadingBannerIdx === idx
                      ? "Uploading..."
                      : "Upload Banner Image"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={uploadingBannerIdx !== null}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        handleBannerUpload(idx, file);
                      }}
                    />
                  </label>
                  <span className="text-[11px] text-ink-muted">
                    Or enter Image URL &amp; File ID below
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Title"
                    required
                    value={banner.title}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        banners: prev.banners.map((item, i) =>
                          i === idx ? { ...item, title: e.target.value } : item
                        ),
                      }))
                    }
                  />
                  <Input
                    label="Subtitle"
                    value={banner.subtitle}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        banners: prev.banners.map((item, i) =>
                          i === idx
                            ? { ...item, subtitle: e.target.value }
                            : item
                        ),
                      }))
                    }
                  />
                  <Input
                    label="Image URL"
                    required
                    value={banner.imageUrl}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        banners: prev.banners.map((item, i) =>
                          i === idx
                            ? { ...item, imageUrl: e.target.value }
                            : item
                        ),
                      }))
                    }
                  />
                  <Input
                    label="ImageKit File ID"
                    required
                    value={banner.fileId}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        banners: prev.banners.map((item, i) =>
                          i === idx ? { ...item, fileId: e.target.value } : item
                        ),
                      }))
                    }
                  />
                  <Input
                    label="Target Link (optional, e.g. /parts)"
                    value={banner.href}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        banners: prev.banners.map((item, i) =>
                          i === idx ? { ...item, href: e.target.value } : item
                        ),
                      }))
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </form>
  );
}
