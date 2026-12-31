export const BRAND_NAME = "ElectroFix EV Care";

export const DEFAULT_SHOP = Object.freeze({
  centerName: BRAND_NAME,
  address: {
    line1: "Plot No 4, Vijay Singh Pathik Nagar, Jan Path",
    line2: "Vikas Nagar, Pratik Nagar, Jhotwara",
    city: "Jaipur",
    state: "Rajasthan",
    postalCode: "302012",
  },
  phone: "9529948612",
  extraPhones: ["7300072777", "6375920306"],
  instagram: "https://www.instagram.com/electrofix_ev_care",
  mapsUrl: "",
  operatingHours: {
    days: "Monday-Saturday",
    open: "09:00",
    close: "19:00",
  },
});

export function formatIndianPhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return String(raw || "");
}

export function getAllShopPhones(settings) {
  const primary = settings?.phone || DEFAULT_SHOP.phone;
  const extras = Array.isArray(settings?.extraPhones)
    ? settings.extraPhones
    : settings?.phone
      ? []
      : DEFAULT_SHOP.extraPhones;
  return [primary, ...extras].filter(Boolean);
}

export function formatFullAddress(address) {
  const source = address || DEFAULT_SHOP.address;
  return [
    source.line1,
    source.line2,
    source.city,
    source.state,
    source.postalCode,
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
  const digits = String(phone || DEFAULT_SHOP.phone).replace(/\D/g, "");
  if (digits.length === 10) return `tel:+91${digits}`;
  return `tel:${digits}`;
}

export function toWhatsAppHref(phone, text = "Hello ElectroFix EV Care, I need help with my EV.") {
  const digits = String(phone || DEFAULT_SHOP.phone).replace(/\D/g, "");
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

export function buildMapsUrl(settings) {
  if (settings?.mapsUrl && typeof settings.mapsUrl === "string" && settings.mapsUrl.trim()) {
    return settings.mapsUrl.trim();
  }
  const query = `${settings?.centerName || BRAND_NAME}, ${formatFullAddress(settings?.address)}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export const DEFAULT_MAP_QUERY =
  "ElectroFix EV Care, Vijay Singh Pathik Nagar, Plot No 4, Jan Path, Vikas Nagar, Pratik Nagar, Jhotwara, Jaipur, Jaipur Nagar Nigam Area, Rajasthan 302012";

export function buildMapsEmbedUrl(settings) {
  const query = settings?.address
    ? `${settings.centerName || BRAND_NAME}, ${formatFullAddress(settings.address)}`
    : DEFAULT_MAP_QUERY;
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
}
