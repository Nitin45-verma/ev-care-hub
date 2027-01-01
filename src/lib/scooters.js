export const SCOOTER_AVAILABILITY = Object.freeze([
  "IN_STOCK",
  "PRE_ORDER",
  "OUT_OF_STOCK",
]);

export const SCOOTER_AVAILABILITY_LABELS = Object.freeze({
  IN_STOCK: "In Stock",
  PRE_ORDER: "Pre-Order",
  OUT_OF_STOCK: "Out of Stock",
});

export const SCOOTER_AVAILABILITY_VARIANTS = Object.freeze({
  IN_STOCK: "success",
  PRE_ORDER: "accent",
  OUT_OF_STOCK: "danger",
});

export const SCOOTER_SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "name_asc", label: "Name: A to Z" },
];

export const ENQUIRY_TYPES = Object.freeze(["TEST_RIDE", "ENQUIRY"]);

export const ENQUIRY_TYPE_LABELS = Object.freeze({
  TEST_RIDE: "Test Ride",
  ENQUIRY: "General Enquiry",
});

export const ENQUIRY_STATUSES = Object.freeze([
  "NEW",
  "CONTACTED",
  "SCHEDULED",
  "CLOSED",
]);

export const ENQUIRY_STATUS_LABELS = Object.freeze({
  NEW: "New",
  CONTACTED: "Contacted",
  SCHEDULED: "Scheduled",
  CLOSED: "Closed",
});

export const ENQUIRY_STATUS_VARIANTS = Object.freeze({
  NEW: "brand",
  CONTACTED: "warning",
  SCHEDULED: "success",
  CLOSED: "neutral",
});

export const SCOOTER_IMAGE_FALLBACK =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450" fill="none">
      <rect width="600" height="450" fill="#f1f5f9"/>
      <rect x="24" y="24" width="552" height="402" rx="16" fill="#ffffff" stroke="#d3e4fe" stroke-width="2"/>
      <circle cx="300" cy="195" r="46" fill="#eaf1ff" stroke="#b3ccff" stroke-width="2"/>
      <path d="M304 171l-18 26h14l-4 22 18-26h-14l4-22z" fill="#0040a8"/>
      <text x="300" y="275" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="600" fill="#001850">Electric Scooter</text>
      <text x="300" y="300" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="13" fill="#68788f">Image unavailable</text>
    </svg>`
  );

export function getScooterImageUrl(url, transform = "tr=w-800,f-auto,q-80") {
  if (!url || typeof url !== "string") {
    return SCOOTER_IMAGE_FALLBACK;
  }

  const trimmed = url.trim();
  if (!trimmed) {
    return SCOOTER_IMAGE_FALLBACK;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname.includes("imagekit.io") && !parsed.searchParams.has("tr")) {
      const separator = parsed.search ? "&" : "?";
      return `${trimmed}${separator}${transform}`;
    }
  } catch {
    return SCOOTER_IMAGE_FALLBACK;
  }

  return trimmed;
}
