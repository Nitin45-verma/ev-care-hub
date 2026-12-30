const CART_STORAGE_KEY = "ev_care_cart_v1";

const DEFAULT_CART = {
  items: [],
  replacementSlot: null,
};

function emitCartUpdated(cart) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("ev-cart-updated", { detail: cart }));
  }
}

export function getCart() {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_CART };
    }
    const parsed = JSON.parse(raw);
    return {
      items: Array.isArray(parsed?.items) ? parsed.items : [],
      replacementSlot: parsed?.replacementSlot ?? null,
    };
  } catch {
    return { ...DEFAULT_CART };
  }
}

export function saveCart(cart) {
  const normalized = {
    items: Array.isArray(cart?.items) ? cart.items : [],
    replacementSlot: cart?.replacementSlot ?? null,
  };
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  emitCartUpdated(normalized);
  return normalized;
}

/**
 * Adds a REPLACE_AT_CENTER part to the cart and sets the shared replacementSlot.
 * Does not create an appointment or hold a slot; checkout handles that.
 */
export function addReplacementItemToCart(part, replacementSlot) {
  const cart = getCart();
  const partId = part.id || part._id;
  const nextItems = [...cart.items];

  const existingIndex = nextItems.findIndex(
    (item) =>
      item.partId === partId && item.fulfillmentType === "REPLACE_AT_CENTER"
  );

  if (existingIndex >= 0) {
    nextItems[existingIndex] = {
      ...nextItems[existingIndex],
      qty: nextItems[existingIndex].qty + 1,
    };
  } else {
    nextItems.push({
      partId,
      slug: part.slug,
      title: part.title,
      sku: part.sku,
      vehicleType: part.vehicleType,
      imageUrl: part.images?.[0]?.url || "",
      qty: 1,
      fulfillmentType: "REPLACE_AT_CENTER",
      price: part.price,
      finalPrice: part.finalPrice,
      discountAmount: part.discountAmount ?? 0,
      laborCharge: part.laborCharge ?? 0,
      gstPercent: part.gstPercent ?? 18,
      isReplacementAvailable: Boolean(part.isReplacementAvailable),
    });
  }

  return saveCart({
    items: nextItems,
    replacementSlot: replacementSlot || cart.replacementSlot,
  });
}

export function clearCart() {
  return saveCart(DEFAULT_CART);
}
