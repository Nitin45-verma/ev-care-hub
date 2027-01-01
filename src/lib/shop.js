export const BRAND_NAME = "ElectroFix EV Care";

export function formatIndianPhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return String(raw || "");
}

export function getAllShopPhones(settings) {
  const primary = settings?.phone ? String(settings.phone).trim() : "";
  const extras = Array.isArray(settings?.extraPhones)
    ? settings.extraPhones.map((p) => String(p || "").trim()).filter(Boolean)
    : [];
  return [primary, ...extras].filter(Boolean);
}

export function formatFullAddress(address) {
  if (!address || typeof address !== "object") return "";
  return [
    address.line1,
    address.line2,
    address.city,
    address.state,
    address.postalCode,
  ]
    .filter(Boolean)
    .join(", ");
}

export function formatTime12h(hhmm) {
  if (typeof hhmm !== "string" || !/^\d{2}:\d{2}$/.test(hhmm)) {
    return hhmm || "";
  }
  const [h, m] = hhmm.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}

export function toTelHref(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `tel:+91${digits}`;
  return `tel:${digits}`;
}

export function toWhatsAppHref(
  phone,
  text = `Hello ${BRAND_NAME}, I need help with my EV.`
) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

export function buildMapsUrl(settings) {
  if (
    settings?.mapsUrl &&
    typeof settings.mapsUrl === "string" &&
    settings.mapsUrl.trim()
  ) {
    return settings.mapsUrl.trim();
  }
  const address = formatFullAddress(settings?.address);
  if (!address) return "";
  const query = `${settings?.centerName || BRAND_NAME}, ${address}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function buildMapsEmbedUrl(settings) {
  const address = formatFullAddress(settings?.address);
  if (!address) return "";
  const query = `${settings?.centerName || BRAND_NAME}, ${address}`;
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
}
