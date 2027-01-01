import { formatPaise } from "./format";

export {
  VEHICLE_GENERATIONS,
  VEHICLE_GENERATION_LABELS,
  VEHICLE_MODEL_LABELS,
  GENERATION_MODELS,
  UNIVERSAL_COMPATIBILITY,
  COMPATIBILITY_VALUES,
  getCompatibilityKey,
  getModelsForGeneration,
  isValidGenerationModel,
  groupCompatibilityByGeneration,
  formatAppointmentVehicle,
} from "./vehicles";

// Legacy label kept strictly for displaying older database records.
export const VEHICLE_TYPE_LABELS = {
  OLA_S1: "Legacy OLA_S1",
  UNIVERSAL: "Universal",
};

export const PART_CATEGORY_LABELS = {
  BATTERY: "Battery",
  MOTOR: "Motor",
  CONTROLLER: "Controller",
  CHARGER: "Charger",
  BRAKE: "Brake",
  TYRE: "Tyre",
  SUSPENSION: "Suspension",
  BODY: "Body",
  ELECTRICAL: "Electrical",
  SERVICE_KIT: "Service Kit",
};

export const PART_CATEGORIES = Object.keys(PART_CATEGORY_LABELS);
export const VEHICLE_TYPES = Object.keys(VEHICLE_TYPE_LABELS);

export const PART_SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "title_asc", label: "Name: A to Z" },
];

export const PART_IMAGE_FALLBACK =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" fill="none">
      <rect width="600" height="400" fill="#f1f5f9"/>
      <rect x="24" y="24" width="552" height="352" rx="16" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
      <circle cx="300" cy="176" r="44" fill="#eef4ff" stroke="#b3ccff" stroke-width="2"/>
      <path d="M304 152l-18 26h14l-4 22 18-26h-14l4-22z" fill="#0040a8"/>
      <text x="300" y="252" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="600" fill="#475569">EV Spare Part</text>
      <text x="300" y="276" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="13" fill="#64748b">Image unavailable</text>
    </svg>`
  );

/**
 * Appends an ImageKit transformation query string (default: tr=w-600,f-auto,q-80)
 * when the URL is hosted on ImageKit and does not already include a tr parameter.
 */
export function getPartImageUrl(url, transform = "tr=w-600,f-auto,q-80") {
  if (!url || typeof url !== "string") {
    return PART_IMAGE_FALLBACK;
  }

  const trimmed = url.trim();
  if (!trimmed) {
    return PART_IMAGE_FALLBACK;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname.includes("imagekit.io") && !parsed.searchParams.has("tr")) {
      const separator = parsed.search ? "&" : "?";
      return `${trimmed}${separator}${transform}`;
    }
  } catch {
    return PART_IMAGE_FALLBACK;
  }

  return trimmed;
}

export function formatDiscountLabel(part) {
  if (!part || !part.discountAmount || part.discountAmount <= 0) {
    return null;
  }
  if (part.discountType === "PERCENT" && part.discountValue > 0) {
    return `${part.discountValue}% OFF`;
  }
  if (part.discountType === "FLAT" && part.discountAmount > 0) {
    return `${formatPaise(part.discountAmount)} OFF`;
  }
  return null;
}

export function getStockBadgeInfo(part) {
  const available = Number.isFinite(part?.availableStock)
    ? part.availableStock
    : 0;
  const isOutOfStock = Boolean(part?.isOutOfStock) || available <= 0;

  if (isOutOfStock) {
    return {
      variant: "danger",
      label: "Out of stock",
      isOutOfStock: true,
    };
  }

  if (part?.isLowStock) {
    return {
      variant: "warning",
      label: `Only ${available} left`,
      isOutOfStock: false,
    };
  }

  return {
    variant: "success",
    label: `In stock (${available})`,
    isOutOfStock: false,
  };
}
