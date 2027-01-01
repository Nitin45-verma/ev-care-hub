import { useEffect, useState } from "react";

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
  const items = Array.isArray(cart?.items) ? cart.items : [];
  const hasReplacement = items.some(
    (item) => item.fulfillmentType === "REPLACE_AT_CENTER"
  );
  const normalized = {
    items,
    replacementSlot: hasReplacement ? (cart?.replacementSlot ?? null) : null,
  };
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  emitCartUpdated(normalized);
  return normalized;
}

function toCartItemSnapshot(part, fulfillmentType, qty) {
  const partId = part.id || part._id;
  return {
    partId,
    slug: part.slug,
    title: part.title,
    sku: part.sku,
    compatibility: Array.isArray(part.compatibility) ? part.compatibility : [],
    vehicleType: part.vehicleType,
    imageUrl: part.images?.[0]?.url || "",
    qty,
    fulfillmentType,
    price: part.price,
    finalPrice: part.finalPrice,
    discountAmount: part.discountAmount ?? 0,
    laborCharge: part.laborCharge ?? 0,
    gstPercent: part.gstPercent ?? 18,
    isReplacementAvailable: Boolean(part.isReplacementAvailable),
  };
}

/**
 * Adds a BUY part to the cart (or increments its quantity).
 * Cart prices are cached estimates only; checkout computes final totals server-side.
 */
export function addBuyItemToCart(part, qty = 1) {
  const cart = getCart();
  const partId = part.id || part._id;
  const safeQty = Math.max(1, Math.min(100, Math.floor(qty) || 1));
  const nextItems = [...cart.items];

  const existingIndex = nextItems.findIndex(
    (item) => item.partId === partId && item.fulfillmentType === "BUY"
  );

  if (existingIndex >= 0) {
    nextItems[existingIndex] = {
      ...nextItems[existingIndex],
      qty: Math.min(100, nextItems[existingIndex].qty + safeQty),
    };
  } else {
    nextItems.push(toCartItemSnapshot(part, "BUY", safeQty));
  }

  return saveCart({
    items: nextItems,
    replacementSlot: cart.replacementSlot,
  });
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
      qty: Math.min(100, nextItems[existingIndex].qty + 1),
    };
  } else {
    nextItems.push(toCartItemSnapshot(part, "REPLACE_AT_CENTER", 1));
  }

  return saveCart({
    items: nextItems,
    replacementSlot: replacementSlot || cart.replacementSlot,
  });
}

export function updateCartItemQty(partId, fulfillmentType, qty) {
  const cart = getCart();
  const nextQty = Math.floor(Number(qty));
  if (!Number.isFinite(nextQty) || nextQty <= 0) {
    return removeCartItem(partId, fulfillmentType);
  }
  const clampedQty = Math.min(100, nextQty);
  const nextItems = cart.items.map((item) =>
    item.partId === partId && item.fulfillmentType === fulfillmentType
      ? { ...item, qty: clampedQty }
      : item
  );
  return saveCart({
    items: nextItems,
    replacementSlot: cart.replacementSlot,
  });
}

export function removeCartItem(partId, fulfillmentType) {
  const cart = getCart();
  const nextItems = cart.items.filter(
    (item) =>
      !(item.partId === partId && item.fulfillmentType === fulfillmentType)
  );
  return saveCart({
    items: nextItems,
    replacementSlot: cart.replacementSlot,
  });
}

export function setCartReplacementSlot(replacementSlot) {
  const cart = getCart();
  return saveCart({
    items: cart.items,
    replacementSlot,
  });
}

export function clearCart() {
  return saveCart(DEFAULT_CART);
}

export function getCartItemCount(cart) {
  const items = Array.isArray(cart?.items) ? cart.items : [];
  return items.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
}

export function useCart() {
  const [cart, setCart] = useState(() => getCart());

  useEffect(() => {
    const sync = () => setCart(getCart());
    const handleCustom = (event) => {
      if (event?.detail) {
        setCart(event.detail);
      } else {
        sync();
      }
    };
    window.addEventListener("ev-cart-updated", handleCustom);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("ev-cart-updated", handleCustom);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return {
    cart,
    itemCount: getCartItemCount(cart),
  };
}
