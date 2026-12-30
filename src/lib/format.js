const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatPaise(paise) {
  if (typeof paise !== "number" || Number.isNaN(paise)) {
    return "₹0";
  }
  return inrFormatter.format(paise / 100);
}
