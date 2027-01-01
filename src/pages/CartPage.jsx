import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Minus,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Truck,
  Wrench,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api, getApiErrorCode, getApiErrorMessage } from "../lib/api";
import {
  clearCart,
  removeCartItem,
  setCartReplacementSlot,
  updateCartItemQty,
  useCart,
} from "../lib/cart";
import { formatKolkataDateLabel, getKolkataTodayIso } from "../lib/date";
import { formatPaise } from "../lib/format";
import {
  PART_IMAGE_FALLBACK,
  VEHICLE_GENERATIONS,
  VEHICLE_GENERATION_LABELS,
  VEHICLE_MODEL_LABELS,
  formatAppointmentVehicle,
  getModelsForGeneration,
  getPartImageUrl,
  groupCompatibilityByGeneration,
  isValidGenerationModel,
} from "../lib/parts";
import { loadRazorpayScript } from "../lib/razorpay";
import { Badge, Button, Input, Skeleton, useToast } from "../components/ui";
import { SlotPickerGrid } from "../components/parts/SlotPickerGrid";

const PENDING_CHECKOUT_STORAGE_KEY = "ev_care_pending_checkout_v1";

const DELIVERY_OPTIONS = [
  {
    value: "PICKUP",
    label: "Center Pickup",
    description: "Collect your parts from our service center counter.",
    icon: Package,
  },
  {
    value: "SHIP",
    label: "Home Delivery",
    description: "Ship parts to your delivery address.",
    icon: Truck,
  },
  {
    value: "CENTER",
    label: "At Service Center",
    description: "Best when all items are Replace on Center.",
    icon: Wrench,
  },
];

function readStoredPendingCheckout(userId) {
  if (!userId) return null;
  try {
    const raw = window.sessionStorage.getItem(PENDING_CHECKOUT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.userId !== userId || !parsed?.order?.id || !parsed?.razorpay?.orderId) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveStoredPendingCheckout(userId, payload) {
  try {
    if (!payload || !userId) {
      window.sessionStorage.removeItem(PENDING_CHECKOUT_STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(
      PENDING_CHECKOUT_STORAGE_KEY,
      JSON.stringify({ ...payload, userId })
    );
  } catch {
    // Ignore storage errors
  }
}

function formatCountdown(ms) {
  if (ms <= 0) return "00:00";
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function mapCheckoutError(error) {
  const code = getApiErrorCode(error);
  const fallback = getApiErrorMessage(error);
  switch (code) {
    case "INSUFFICIENT_STOCK":
      return "One or more parts in your cart are out of stock or exceed available quantity. Please reduce quantity or remove unavailable items.";
    case "SLOT_FULL":
      return "The selected service slot just filled up. Please pick another time slot.";
    case "SLOT_IN_PAST":
      return "The selected service slot is in the past. Please choose an upcoming time slot.";
    case "SLOT_OUTSIDE_HOURS":
      return "The selected time slot is outside service center operating hours.";
    case "APPOINTMENT_NOT_FOUND":
    case "APPOINTMENT_NOT_ACTIVE":
      return "The selected existing appointment is no longer active. Please pick another appointment or a new slot.";
    case "RATE_LIMITED":
      return "Too many checkout attempts. Please wait a moment before trying again.";
    default:
      return fallback;
  }
}

function mapRefundReason(reason) {
  if (!reason) return "Your 15-minute hold expired before payment completed.";
  if (reason.includes("STOCK")) {
    return "Your hold expired and one or more parts went out of stock before payment completed.";
  }
  if (reason.includes("SLOT") || reason.includes("APPOINTMENT")) {
    return "Your hold expired and the service bay slot was taken before payment completed.";
  }
  return `Automatic refund triggered (${reason}).`;
}

export function CartPage() {
  const { user, isAuthenticated } = useAuth();
  const { cart } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const todayIso = getKolkataTodayIso();

  const items = cart.items;
  const hasReplacementItems = items.some(
    (item) => item.fulfillmentType === "REPLACE_AT_CENTER"
  );
  const hasBuyItems = items.some((item) => item.fulfillmentType === "BUY");

  const [deliveryMethod, setDeliveryMethod] = useState(() =>
    hasReplacementItems && !hasBuyItems ? "CENTER" : "PICKUP"
  );
  const [shippingAddress, setShippingAddress] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
  });

  // Slot editor state for REPLACE_AT_CENTER items
  const [isEditingSlot, setIsEditingSlot] = useState(false);
  const [slotMode, setSlotMode] = useState("NEW_SLOT");
  const [slotGeneration, setSlotGeneration] = useState("");
  const [slotModel, setSlotModel] = useState("");
  const [slotDate, setSlotDate] = useState(todayIso);
  const [slotTime, setSlotTime] = useState("");
  const [slotNotes, setSlotNotes] = useState("");
  const [selectedAppointmentId, setSelectedAppointmentId] = useState("");
  const [slotError, setSlotError] = useState("");

  // Checkout / Payment / Receipt state
  const [pendingCheckout, setPendingCheckout] = useState(() =>
    readStoredPendingCheckout(user?.id)
  );
  const [unverifiedPayment, setUnverifiedPayment] = useState(null);
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [refundNotice, setRefundNotice] = useState(null);
  const [checkoutError, setCheckoutError] = useState("");
  const [paymentMessage, setPaymentMessage] = useState(null);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [isOpeningRazorpay, setIsOpeningRazorpay] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Sync user defaults into shipping address when auth loads
  useEffect(() => {
    if (!user) return;
    setShippingAddress((prev) => ({
      ...prev,
      name: prev.name || user.name || "",
      phone: prev.phone || user.phone || "",
    }));
  }, [user]);

  // Restore pending checkout for signed-in user
  useEffect(() => {
    if (user?.id) {
      const stored = readStoredPendingCheckout(user.id);
      if (stored) {
        setPendingCheckout(stored);
      }
    } else {
      setPendingCheckout(null);
    }
  }, [user?.id]);

  // Countdown timer for active 15-minute hold
  useEffect(() => {
    if (!pendingCheckout?.order?.holdExpiresAt) return undefined;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [pendingCheckout?.order?.holdExpiresAt]);

  // Keep deliveryMethod valid when cart composition changes
  useEffect(() => {
    if (hasBuyItems && deliveryMethod === "CENTER") {
      setDeliveryMethod("PICKUP");
    }
  }, [hasBuyItems, deliveryMethod]);

  const {
    data: upcomingAppointments = [],
    isLoading: isAppointmentsLoading,
  } = useQuery({
    queryKey: ["my-appointments-for-cart"],
    queryFn: async () => {
      const res = await api.get("/appointments/my");
      const list = res.data?.data?.items ?? [];
      return list.filter(
        (appt) =>
          ["PENDING", "CONFIRMED"].includes(appt.status) &&
          appt.date >= todayIso
      );
    },
    enabled: isAuthenticated && hasReplacementItems && (isEditingSlot || !cart.replacementSlot),
    staleTime: 30 * 1000,
    retry: 1,
  });

  const holdExpiresMs = pendingCheckout?.order?.holdExpiresAt
    ? new Date(pendingCheckout.order.holdExpiresAt).getTime()
    : 0;
  const remainingHoldMs = holdExpiresMs ? Math.max(0, holdExpiresMs - nowMs) : 0;
  const isHoldExpired = Boolean(pendingCheckout && holdExpiresMs > 0 && remainingHoldMs <= 0);

  // Estimated client-side summary (strictly non-authoritative)
  const estimatedSummary = useMemo(() => {
    let partsTotal = 0;
    let laborTotal = 0;
    for (const item of items) {
      const qty = Number(item.qty) || 1;
      partsTotal += (Number(item.finalPrice) || 0) * qty;
      if (item.fulfillmentType === "REPLACE_AT_CENTER") {
        laborTotal += (Number(item.laborCharge) || 0) * qty;
      }
    }
    return {
      partsTotal,
      laborTotal,
      estimatedSubtotal: partsTotal + laborTotal,
    };
  }, [items]);

  const openSlotEditor = () => {
    const existing = cart.replacementSlot;
    setSlotError("");
    if (existing?.mode === "EXISTING_APPOINTMENT" && existing.appointmentId) {
      setSlotMode("EXISTING_APPOINTMENT");
      setSelectedAppointmentId(existing.appointmentId);
      setSlotDate(todayIso);
      setSlotTime("");
    } else if (existing?.mode === "NEW_SLOT") {
      setSlotMode("NEW_SLOT");
      const nextGen = VEHICLE_GENERATIONS.includes(existing.generation)
        ? existing.generation
        : "";
      setSlotGeneration(nextGen);
      setSlotModel(
        nextGen && isValidGenerationModel(nextGen, existing.model)
          ? existing.model
          : ""
      );
      setSlotDate(existing.date && existing.date >= todayIso ? existing.date : todayIso);
      setSlotTime(existing.timeSlot || "");
      setSlotNotes(existing.notes || "");
      setSelectedAppointmentId("");
    } else {
      setSlotMode("NEW_SLOT");
      setSlotGeneration("");
      setSlotModel("");
      setSlotDate(todayIso);
      setSlotTime("");
      setSlotNotes("");
      setSelectedAppointmentId("");
    }
    setIsEditingSlot(true);
  };

  const handleSaveSlot = () => {
    setSlotError("");
    if (slotMode === "NEW_SLOT") {
      if (!slotGeneration) {
        setSlotError("Please select your scooter generation.");
        return;
      }
      if (!slotModel || !isValidGenerationModel(slotGeneration, slotModel)) {
        setSlotError("Please select your scooter model.");
        return;
      }
      if (!slotDate || slotDate < todayIso) {
        setSlotError("Please select today or a future date in IST.");
        return;
      }
      if (!slotTime) {
        setSlotError("Please choose an available time slot.");
        return;
      }
      setCartReplacementSlot({
        mode: "NEW_SLOT",
        generation: slotGeneration,
        model: slotModel,
        date: slotDate,
        timeSlot: slotTime,
        notes: slotNotes.trim(),
      });
      setIsEditingSlot(false);
      toast({
        title: "Installation slot updated",
        description: `${formatKolkataDateLabel(slotDate)} (${slotTime})`,
        variant: "success",
      });
      return;
    }

    const chosen = upcomingAppointments.find(
      (a) => (a.id || a._id) === selectedAppointmentId
    );
    if (!chosen) {
      setSlotError("Please select an existing upcoming appointment.");
      return;
    }
    setCartReplacementSlot({
      mode: "EXISTING_APPOINTMENT",
      appointmentId: chosen.id || chosen._id,
      appointmentSummary: {
        date: chosen.date,
        timeSlot: chosen.timeSlot,
        generation: chosen.generation,
        vehicleType: chosen.vehicleType,
        model: chosen.model,
        status: chosen.status,
      },
    });
    setIsEditingSlot(false);
    toast({
      title: "Attached to existing appointment",
      description: `${formatKolkataDateLabel(chosen.date)} (${chosen.timeSlot})`,
      variant: "success",
    });
  };

  const handleCancelPendingHold = () => {
    saveStoredPendingCheckout(user?.id, null);
    setPendingCheckout(null);
    setUnverifiedPayment(null);
    setPaymentMessage(null);
    setCheckoutError("");
  };

  const verifyPaymentWithServer = async (paymentPayload) => {
    setIsVerifying(true);
    setCheckoutError("");
    setPaymentMessage(null);
    try {
      const res = await api.post("/payments/verify", paymentPayload);
      const data = res.data?.data;

      if (data?.refunded) {
        saveStoredPendingCheckout(user?.id, null);
        setPendingCheckout(null);
        setUnverifiedPayment(null);
        setRefundNotice({
          orderNumber: data.order?.orderNumber,
          amount: data.order?.grandTotal,
          reason: mapRefundReason(data.refundReason),
        });
        toast({
          title: "Payment refunded",
          description: "Your hold had expired and could not be re-reserved.",
          variant: "warning",
        });
        return;
      }

      // Payment confirmed by server — only now clear the cart!
      clearCart();
      saveStoredPendingCheckout(user?.id, null);
      setPendingCheckout(null);
      setUnverifiedPayment(null);
      setReceiptOrder(data?.order || null);
      toast({
        title: "Payment confirmed!",
        description: `Order ${data?.order?.orderNumber || ""} is confirmed.`,
        variant: "success",
      });
    } catch (err) {
      // Slow confirmation or network error: keep unverifiedPayment so user can retry without duplicate order
      setUnverifiedPayment(paymentPayload);
      setPaymentMessage({
        variant: "warning",
        title: "Payment received — confirmation is taking longer than expected",
        text: `${getApiErrorMessage(err)} Do not place a new order. Click "Retry Verification" or "Check Order Status" below.`,
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCheckOrderStatus = async () => {
    if (!pendingCheckout?.order?.id) return;
    setIsVerifying(true);
    try {
      const res = await api.get("/orders/my");
      const myOrders = res.data?.data?.items ?? [];
      const matched = myOrders.find(
        (o) =>
          o.id === pendingCheckout.order.id ||
          o.orderNumber === pendingCheckout.order.orderNumber
      );

      if (
        matched &&
        (matched.payment?.status === "PAID" ||
          ["CONFIRMED", "PROCESSING", "READY", "COMPLETED"].includes(
            matched.orderStatus
          ))
      ) {
        clearCart();
        saveStoredPendingCheckout(user?.id, null);
        setPendingCheckout(null);
        setUnverifiedPayment(null);
        setReceiptOrder(matched);
        toast({
          title: "Order confirmed!",
          description: `Order ${matched.orderNumber} is confirmed.`,
          variant: "success",
        });
        return;
      }

      if (matched?.orderStatus === "REFUNDED" || matched?.payment?.status === "REFUNDED") {
        saveStoredPendingCheckout(user?.id, null);
        setPendingCheckout(null);
        setUnverifiedPayment(null);
        setRefundNotice({
          orderNumber: matched.orderNumber,
          amount: matched.grandTotal,
          reason: mapRefundReason(matched.payment?.failureReason),
        });
        return;
      }

      toast({
        title: "Still awaiting confirmation",
        description: "Your payment has not been marked paid yet. You can retry verification or retry payment.",
        variant: "info",
      });
    } catch (err) {
      toast({
        title: "Could not check order status",
        description: getApiErrorMessage(err),
        variant: "error",
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const openRazorpayModal = async (checkoutData) => {
    const active = checkoutData || pendingCheckout;
    if (!active?.razorpay?.keyId || !active?.razorpay?.orderId) {
      setCheckoutError("Missing Razorpay order details. Please refresh checkout.");
      return;
    }

    setIsOpeningRazorpay(true);
    setPaymentMessage(null);
    setCheckoutError("");

    try {
      const RazorpayCtor = await loadRazorpayScript();

      const options = {
        key: active.razorpay.keyId,
        amount: active.razorpay.amount,
        currency: active.razorpay.currency || "INR",
        name: "ElectroFix EV Care",
        description: `Order ${active.order.orderNumber}`,
        order_id: active.razorpay.orderId,
        prefill: {
          name: user?.name || shippingAddress.name || "",
          email: user?.email || "",
          contact: user?.phone || shippingAddress.phone || "",
        },
        theme: {
          color:
            getComputedStyle(document.documentElement)
              .getPropertyValue("--color-brand-600")
              .trim() || "currentColor",
        },
        handler: (response) => {
          verifyPaymentWithServer({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
        },
        modal: {
          ondismiss: () => {
            setPaymentMessage({
              variant: "info",
              title: "Payment modal closed",
              text: "No duplicate order was created. Your stock and slot hold remain active—click \"Pay with Razorpay\" to retry.",
            });
          },
        },
      };

      const rzp = new RazorpayCtor(options);
      rzp.on("payment.failed", (response) => {
        const desc =
          response?.error?.description ||
          "Payment failed or was declined. Please try again.";
        setPaymentMessage({
          variant: "danger",
          title: "Payment failed",
          text: `${desc} Your hold is still active—click "Pay with Razorpay" to retry without creating a duplicate order.`,
        });
      });

      rzp.open();
    } catch (err) {
      setCheckoutError(
        err?.message || "Unable to open Razorpay Checkout. Please try again."
      );
    } finally {
      setIsOpeningRazorpay(false);
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setCheckoutError("");
    setPaymentMessage(null);
    setRefundNotice(null);

    if (!isAuthenticated) {
      toast({
        title: "Sign in required",
        description: "Please sign in to proceed with checkout.",
        variant: "info",
      });
      navigate("/login", { state: { from: location } });
      return;
    }

    if (items.length === 0) {
      setCheckoutError("Your cart is empty.");
      return;
    }

    if (hasReplacementItems && !cart.replacementSlot) {
      setCheckoutError(
        "Please select a shared installation slot or existing appointment for your Replace on Center items."
      );
      return;
    }

    if (deliveryMethod === "SHIP") {
      const cleanPhone = shippingAddress.phone.trim();
      const cleanPin = shippingAddress.postalCode.trim();
      if (shippingAddress.name.trim().length < 2) {
        setCheckoutError("Please enter a recipient name for delivery.");
        return;
      }
      if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
        setCheckoutError("Please enter a valid 10-digit Indian mobile number.");
        return;
      }
      if (shippingAddress.line1.trim().length < 2) {
        setCheckoutError("Please enter street / address line 1.");
        return;
      }
      if (shippingAddress.city.trim().length < 2 || shippingAddress.state.trim().length < 2) {
        setCheckoutError("Please enter both city and state.");
        return;
      }
      if (!/^[1-9]\d{5}$/.test(cleanPin)) {
        setCheckoutError("Please enter a valid 6-digit PIN code.");
        return;
      }
    }

    // Reuse active non-expired hold if already created
    if (pendingCheckout && !isHoldExpired) {
      await openRazorpayModal(pendingCheckout);
      return;
    }

    setIsCheckingOut(true);
    try {
      const payload = {
        items: items.map((item) => ({
          partId: item.partId,
          qty: item.qty,
          fulfillmentType: item.fulfillmentType,
        })),
        deliveryMethod,
      };

      if (deliveryMethod === "SHIP") {
        payload.shippingAddress = {
          name: shippingAddress.name.trim(),
          phone: shippingAddress.phone.trim(),
          line1: shippingAddress.line1.trim(),
          line2: shippingAddress.line2.trim(),
          city: shippingAddress.city.trim(),
          state: shippingAddress.state.trim(),
          postalCode: shippingAddress.postalCode.trim(),
        };
      }

      if (hasReplacementItems && cart.replacementSlot) {
        if (cart.replacementSlot.mode === "EXISTING_APPOINTMENT") {
          payload.appointmentId = cart.replacementSlot.appointmentId;
        } else {
          payload.appointment = {
            generation: cart.replacementSlot.generation,
            model: cart.replacementSlot.model,
            serviceType: "INSTALLATION",
            date: cart.replacementSlot.date,
            timeSlot: cart.replacementSlot.timeSlot,
            notes: cart.replacementSlot.notes || "",
          };
        }
      }

      const res = await api.post("/orders/checkout", payload);
      const data = res.data?.data;

      if (!data?.order || !data?.razorpay?.keyId || !data?.razorpay?.orderId) {
        throw new Error("Invalid checkout response from server.");
      }

      const nextPending = {
        order: data.order,
        razorpay: data.razorpay,
      };
      setPendingCheckout(nextPending);
      saveStoredPendingCheckout(user?.id, nextPending);
      setNowMs(Date.now());
    } catch (err) {
      setCheckoutError(mapCheckoutError(err));
    } finally {
      setIsCheckingOut(false);
    }
  };

  // 1. Confirmation Receipt View
  if (receiptOrder) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="rounded-2xl border border-emerald-200 bg-surface p-6 shadow-card space-y-5 sm:p-8">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <Badge variant="success">Order Confirmed</Badge>
              <h1 className="mt-2 text-2xl font-bold text-ink">
                Thank you for your order!
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                Order <span className="font-semibold text-ink">{receiptOrder.orderNumber}</span>{" "}
                has been confirmed and your payment is verified.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-canvas p-4 space-y-2 text-sm">
            <div className="flex justify-between text-ink-muted">
              <span>Order Status</span>
              <span className="font-semibold text-ink">{receiptOrder.orderStatus}</span>
            </div>
            <div className="flex justify-between text-ink-muted">
              <span>Delivery Method</span>
              <span className="font-semibold text-ink">{receiptOrder.deliveryMethod}</span>
            </div>
            {receiptOrder.payment?.razorpayPaymentId ? (
              <div className="flex justify-between text-ink-muted">
                <span>Payment ID</span>
                <span className="font-mono text-xs text-ink">
                  {receiptOrder.payment.razorpayPaymentId}
                </span>
              </div>
            ) : null}
          </div>

          {Array.isArray(receiptOrder.items) && receiptOrder.items.length > 0 ? (
            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-ink">Items</h2>
              <div className="divide-y divide-border rounded-xl border border-border bg-surface">
                {receiptOrder.items.map((item, idx) => (
                  <div
                    key={`${item.partId}-${item.fulfillmentType}-${idx}`}
                    className="flex items-center justify-between gap-3 p-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{item.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            item.fulfillmentType === "REPLACE_AT_CENTER"
                              ? "brand"
                              : "info"
                          }
                        >
                          {item.fulfillmentType}
                        </Badge>
                        <span className="text-xs text-ink-muted">Qty: {item.qty}</span>
                      </div>
                    </div>
                    <span className="font-semibold text-ink">
                      {formatPaise(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="rounded-xl border border-border bg-surface p-4 space-y-2 text-sm">
            <div className="flex justify-between text-ink-muted">
              <span>Subtotal</span>
              <span>{formatPaise(receiptOrder.subtotal)}</span>
            </div>
            {receiptOrder.discountTotal > 0 ? (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>-{formatPaise(receiptOrder.discountTotal)}</span>
              </div>
            ) : null}
            {receiptOrder.laborTotal > 0 ? (
              <div className="flex justify-between text-ink-muted">
                <span>Installation Labor</span>
                <span>{formatPaise(receiptOrder.laborTotal)}</span>
              </div>
            ) : null}
            <div className="flex justify-between text-ink-muted">
              <span>GST</span>
              <span>{formatPaise(receiptOrder.taxTotal)}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-2 text-base font-bold text-ink">
              <span>Total Paid</span>
              <span>{formatPaise(receiptOrder.grandTotal)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link to="/account">
              <Button variant="primary">View My Orders &amp; Appointments</Button>
            </Link>
            <Link to="/parts">
              <Button variant="outline">Continue Shopping</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 2. Empty Cart View
  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        {refundNotice ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 space-y-1">
            <p className="font-semibold">
              Payment Refunded ({refundNotice.orderNumber})
            </p>
            <p>{refundNotice.reason}</p>
          </div>
        ) : null}

        <div className="rounded-2xl border border-border bg-surface p-8 text-center shadow-card space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-ink-muted">
            <ShoppingCart className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-ink">Your cart is empty</h1>
            <p className="text-sm text-ink-muted">
              Browse EV spare parts to buy directly or schedule a Replace on Center installation.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <Link to="/parts">
              <Button variant="primary">
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                Browse Parts Store
              </Button>
            </Link>
            <Link to="/appointments">
              <Button variant="outline">
                <Wrench className="h-4 w-4" aria-hidden="true" />
                Book Service
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const cartLocked = Boolean(pendingCheckout);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Cart &amp; Checkout
          </h1>
          <p className="text-sm text-ink-muted">
            Review your items, confirm any shared installation slot, and pay securely via Razorpay.
          </p>
        </div>
        <Link to="/parts">
          <Button variant="ghost" size="sm">
            Continue shopping
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </Link>
      </div>

      {refundNotice ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 space-y-1">
          <p className="font-semibold">
            Automatic Refund Issued ({refundNotice.orderNumber} — {formatPaise(refundNotice.amount)})
          </p>
          <p>{refundNotice.reason}</p>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Cart Items + Shared Slot */}
        <div className="space-y-6 lg:col-span-7">
          {cartLocked ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-info-50 p-3.5 text-xs text-info-800">
              <span>
                Your cart is locked for order{" "}
                <strong>{pendingCheckout.order.orderNumber}</strong> while the 15-minute hold is active.
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCancelPendingHold}
              >
                Edit Cart / New Checkout
              </Button>
            </div>
          ) : null}

          <div className="divide-y divide-border rounded-2xl border border-border bg-surface shadow-card">
            {items.map((item) => {
              const isReplace = item.fulfillmentType === "REPLACE_AT_CENTER";
              const imageSrc = getPartImageUrl(
                item.imageUrl,
                "tr=w-240,f-auto,q-80"
              );
              const linePartEstimate = (Number(item.finalPrice) || 0) * item.qty;
              const lineLaborEstimate = isReplace
                ? (Number(item.laborCharge) || 0) * item.qty
                : 0;

              return (
                <div
                  key={`${item.partId}-${item.fulfillmentType}`}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3.5">
                    <Link
                      to={`/parts/${item.slug}`}
                      className="h-20 w-24 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-muted"
                    >
                      <img
                        src={imageSrc}
                        alt={item.title}
                        onError={(e) => {
                          if (e.currentTarget.src !== PART_IMAGE_FALLBACK) {
                            e.currentTarget.src = PART_IMAGE_FALLBACK;
                          }
                        }}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={isReplace ? "brand" : "info"}>
                          {item.fulfillmentType}
                        </Badge>
                        {(() => {
                          const compat = groupCompatibilityByGeneration(item.compatibility);
                          if (compat.isUniversal) {
                            return <Badge variant="neutral">Universal</Badge>;
                          }
                          if (!compat.isEmpty) {
                            return compat.groups.map((g) => (
                              <Badge key={g.generation} variant="neutral">
                                {g.label}: {g.models.map((m) => m.label).join(", ")}
                              </Badge>
                            ));
                          }
                          return null;
                        })()}
                      </div>

                      <Link
                        to={`/parts/${item.slug}`}
                        className="block text-sm font-semibold text-ink hover:text-brand-700"
                      >
                        {item.title}
                      </Link>
                      <p className="text-xs text-ink-subtle">SKU: {item.sku}</p>

                      <p className="text-xs text-ink-muted">
                        Est. {formatPaise(item.finalPrice)} each
                        {isReplace
                          ? ` + ${
                              item.laborCharge > 0
                                ? `${formatPaise(item.laborCharge)} labor`
                                : "included labor"
                            }`
                          : ""}
                        {" (+ GST)"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <div className="text-right">
                      <p className="text-sm font-bold text-ink">
                        Est. {formatPaise(linePartEstimate + lineLaborEstimate)}
                      </p>
                      <p className="text-[11px] text-ink-subtle">excl. GST</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center rounded-lg border border-border bg-canvas">
                        <button
                          type="button"
                          disabled={cartLocked || item.qty <= 1}
                          onClick={() =>
                            updateCartItemQty(
                              item.partId,
                              item.fulfillmentType,
                              item.qty - 1
                            )
                          }
                          aria-label={`Decrease quantity of ${item.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center text-ink-muted hover:text-ink disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-8 text-center text-sm font-semibold text-ink">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          disabled={cartLocked || item.qty >= 100}
                          onClick={() =>
                            updateCartItemQty(
                              item.partId,
                              item.fulfillmentType,
                              item.qty + 1
                            )
                          }
                          aria-label={`Increase quantity of ${item.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center text-ink-muted hover:text-ink disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={cartLocked}
                        onClick={() =>
                          removeCartItem(item.partId, item.fulfillmentType)
                        }
                        aria-label={`Remove ${item.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-ink-muted hover:border-red-200 hover:bg-danger-50 hover:text-danger-600 disabled:opacity-40 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Shared Slot / Appointment for REPLACE_AT_CENTER items */}
          {hasReplacementItems ? (
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-card space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-ink">
                    Shared Installation Appointment
                  </h2>
                </div>
                {!cartLocked && !isEditingSlot ? (
                  <Button variant="outline" size="sm" onClick={openSlotEditor}>
                    {cart.replacementSlot ? "Change Slot" : "Select Slot"}
                  </Button>
                ) : null}
              </div>

              <p className="text-xs text-ink-muted">
                All <span className="font-semibold">REPLACE_AT_CENTER</span> items in this order share one service center appointment.
              </p>

              {!isEditingSlot ? (
                cart.replacementSlot ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-sm space-y-1">
                    {cart.replacementSlot.mode === "EXISTING_APPOINTMENT" ? (
                      <>
                        <p className="font-semibold text-ink">
                          Existing Appointment:{" "}
                          {formatKolkataDateLabel(
                            cart.replacementSlot.appointmentSummary?.date
                          )}{" "}
                          · {cart.replacementSlot.appointmentSummary?.timeSlot}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {formatAppointmentVehicle(cart.replacementSlot.appointmentSummary)}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-semibold text-ink">
                          New Slot: {formatKolkataDateLabel(cart.replacementSlot.date)} ·{" "}
                          {cart.replacementSlot.timeSlot}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {formatAppointmentVehicle(cart.replacementSlot)}
                        </p>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                    No installation slot selected yet. Click &ldquo;Select Slot&rdquo; to pick a time slot or attach an existing appointment.
                  </div>
                )
              ) : (
                <div className="space-y-4 border-t border-border pt-4">
                  <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-surface-muted p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSlotMode("NEW_SLOT");
                        setSlotError("");
                      }}
                      className={[
                        "rounded-md px-2.5 py-2 text-xs font-semibold cursor-pointer",
                        slotMode === "NEW_SLOT"
                          ? "bg-surface text-ink shadow-sm"
                          : "text-ink-muted hover:text-ink",
                      ].join(" ")}
                    >
                      Pick a new slot
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSlotMode("EXISTING_APPOINTMENT");
                        setSlotError("");
                      }}
                      className={[
                        "rounded-md px-2.5 py-2 text-xs font-semibold cursor-pointer",
                        slotMode === "EXISTING_APPOINTMENT"
                          ? "bg-surface text-ink shadow-sm"
                          : "text-ink-muted hover:text-ink",
                      ].join(" ")}
                    >
                      Existing booking
                    </button>
                  </div>

                  {slotMode === "NEW_SLOT" ? (
                    <div className="space-y-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="cart-slot-generation"
                            className="mb-1 block text-xs font-medium text-ink"
                          >
                            Generation
                          </label>
                          <select
                            id="cart-slot-generation"
                            value={slotGeneration}
                            onChange={(e) => {
                              setSlotGeneration(e.target.value);
                              setSlotModel("");
                            }}
                            className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                          >
                            <option value="">Select generation</option>
                            {VEHICLE_GENERATIONS.map((gen) => (
                              <option key={gen} value={gen}>
                                {VEHICLE_GENERATION_LABELS[gen]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label
                            htmlFor="cart-slot-model"
                            className="mb-1 block text-xs font-medium text-ink"
                          >
                            Model
                          </label>
                          <select
                            id="cart-slot-model"
                            value={slotModel}
                            disabled={!slotGeneration}
                            onChange={(e) => setSlotModel(e.target.value)}
                            className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-subtle focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                          >
                            <option value="">
                              {slotGeneration ? "Select model" : "Select generation first"}
                            </option>
                            {getModelsForGeneration(slotGeneration).map((m) => (
                              <option key={m} value={m}>
                                {VEHICLE_MODEL_LABELS[m]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="cart-slot-date"
                          className="mb-1 block text-xs font-medium text-ink"
                        >
                          Preferred date (IST)
                        </label>
                        <input
                          id="cart-slot-date"
                          type="date"
                          min={todayIso}
                          value={slotDate}
                          onChange={(e) => {
                            setSlotDate(e.target.value);
                            setSlotTime("");
                          }}
                          className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        />
                      </div>

                      <SlotPickerGrid
                        date={slotDate}
                        selectedSlot={slotTime}
                        onSelectSlot={setSlotTime}
                      />

                      <Input
                        label="Installation notes (optional)"
                        value={slotNotes}
                        onChange={(e) => setSlotNotes(e.target.value)}
                        placeholder="Any specific instructions for the technician"
                      />
                    </div>
                  ) : !isAuthenticated ? (
                    <div className="rounded-lg border border-border bg-canvas p-3 text-xs text-ink-muted">
                      Sign in to attach an existing appointment.
                    </div>
                  ) : isAppointmentsLoading ? (
                    <div className="space-y-2">
                      <Skeleton className="h-14 w-full" />
                      <Skeleton className="h-14 w-full" />
                    </div>
                  ) : upcomingAppointments.length === 0 ? (
                    <div className="rounded-lg border border-border bg-canvas p-3 text-xs text-ink-muted">
                      No upcoming PENDING or CONFIRMED appointments found. Switch to &ldquo;Pick a new slot&rdquo;.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {upcomingAppointments.map((appt) => {
                        const apptId = appt.id || appt._id;
                        const isSelected = selectedAppointmentId === apptId;
                        return (
                          <button
                            key={apptId}
                            type="button"
                            onClick={() => setSelectedAppointmentId(apptId)}
                            className={[
                              "w-full rounded-xl border p-3 text-left transition-colors cursor-pointer",
                              isSelected
                                ? "border-brand-600 bg-brand-50"
                                : "border-border bg-surface hover:bg-surface-muted",
                            ].join(" ")}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                                <Calendar className="h-3.5 w-3.5 text-brand-600" />
                                {formatKolkataDateLabel(appt.date)} · {appt.timeSlot}
                              </span>
                              <Badge variant="neutral">{appt.status}</Badge>
                            </div>
                            <p className="mt-1 text-xs text-ink-muted">
                              {formatAppointmentVehicle(appt)}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {slotError ? (
                    <p className="text-xs font-medium text-danger-600">{slotError}</p>
                  ) : null}

                  <div className="flex items-center gap-2">
                    <Button variant="primary" size="sm" onClick={handleSaveSlot}>
                      Save Slot
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsEditingSlot(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Right Column: Checkout Form & Server Totals / Razorpay */}
        <div className="space-y-5 lg:col-span-5">
          {!pendingCheckout ? (
            <form
              onSubmit={handleCheckout}
              className="rounded-2xl border border-border bg-surface p-5 shadow-card space-y-5"
            >
              <div>
                <h2 className="text-lg font-bold text-ink">Checkout Details</h2>
                <p className="text-xs text-ink-muted">
                  Cart prices are estimates only. Final prices, discounts, labor, and GST are computed by the server.
                </p>
              </div>

              {/* Delivery Method */}
              <div className="space-y-2">
                <p className="text-sm font-medium text-ink">Delivery method</p>
                <div className="space-y-2">
                  {DELIVERY_OPTIONS.filter((opt) =>
                    opt.value === "CENTER" ? !hasBuyItems : true
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const selected = deliveryMethod === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDeliveryMethod(opt.value)}
                        className={[
                          "flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer",
                          selected
                            ? "border-brand-600 bg-brand-50/70"
                            : "border-border bg-surface hover:bg-surface-muted",
                        ].join(" ")}
                      >
                        <Icon
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            selected ? "text-brand-600" : "text-ink-muted"
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink">
                            {opt.label}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {opt.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Shipping Address when SHIP */}
              {deliveryMethod === "SHIP" ? (
                <div className="space-y-3 border-t border-border pt-4">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <MapPin className="h-4 w-4 text-brand-600" aria-hidden="true" />
                    Shipping Address
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="Full name"
                      value={shippingAddress.name}
                      onChange={(e) =>
                        setShippingAddress((p) => ({ ...p, name: e.target.value }))
                      }
                      required
                    />
                    <Input
                      label="10-digit mobile"
                      value={shippingAddress.phone}
                      onChange={(e) =>
                        setShippingAddress((p) => ({ ...p, phone: e.target.value }))
                      }
                      placeholder="10-digit mobile number"
                      required
                    />
                  </div>
                  <Input
                    label="Address line 1"
                    value={shippingAddress.line1}
                    onChange={(e) =>
                      setShippingAddress((p) => ({ ...p, line1: e.target.value }))
                    }
                    placeholder="House / Flat / Street"
                    required
                  />
                  <Input
                    label="Address line 2 (optional)"
                    value={shippingAddress.line2}
                    onChange={(e) =>
                      setShippingAddress((p) => ({ ...p, line2: e.target.value }))
                    }
                    placeholder="Landmark / Area"
                  />
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Input
                      label="City"
                      value={shippingAddress.city}
                      onChange={(e) =>
                        setShippingAddress((p) => ({ ...p, city: e.target.value }))
                      }
                      required
                    />
                    <Input
                      label="State"
                      value={shippingAddress.state}
                      onChange={(e) =>
                        setShippingAddress((p) => ({ ...p, state: e.target.value }))
                      }
                      required
                    />
                    <Input
                      label="PIN code"
                      value={shippingAddress.postalCode}
                      onChange={(e) =>
                        setShippingAddress((p) => ({
                          ...p,
                          postalCode: e.target.value,
                        }))
                      }
                      placeholder="6-digit PIN code"
                      required
                    />
                  </div>
                </div>
              ) : null}

              {/* Estimated Summary */}
              <div className="rounded-xl border border-border bg-canvas p-4 space-y-2 text-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  Cart Estimate (Before Server Calculation)
                </p>
                <div className="flex justify-between text-ink-muted">
                  <span>Est. parts</span>
                  <span>{formatPaise(estimatedSummary.partsTotal)}</span>
                </div>
                {estimatedSummary.laborTotal > 0 ? (
                  <div className="flex justify-between text-ink-muted">
                    <span>Est. labor</span>
                    <span>{formatPaise(estimatedSummary.laborTotal)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between border-t border-border pt-2 font-semibold text-ink">
                  <span>Est. subtotal (excl. GST)</span>
                  <span>{formatPaise(estimatedSummary.estimatedSubtotal)}</span>
                </div>
              </div>

              {checkoutError ? (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-danger-50 p-3 text-xs text-danger-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{checkoutError}</span>
                </div>
              ) : null}

              {isAuthenticated ? (
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  isLoading={isCheckingOut}
                >
                  Lock Hold &amp; Calculate Final Total
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  onClick={() => navigate("/login", { state: { from: location } })}
                >
                  Sign in to Checkout
                </Button>
              )}
            </form>
          ) : (
            /* Active Hold + Server Totals + Razorpay Payment */
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-card space-y-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Badge variant={isHoldExpired ? "danger" : "brand"}>
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {isHoldExpired
                      ? "Hold Expired"
                      : `Hold expires in ${formatCountdown(remainingHoldMs)}`}
                  </Badge>
                  <h2 className="mt-2 text-lg font-bold text-ink">
                    Order {pendingCheckout.order.orderNumber}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Authoritative totals calculated by the server.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-canvas p-4 space-y-2 text-sm">
                <div className="flex justify-between text-ink-muted">
                  <span>Parts subtotal</span>
                  <span>{formatPaise(pendingCheckout.order.subtotal)}</span>
                </div>
                {pendingCheckout.order.discountTotal > 0 ? (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span>-{formatPaise(pendingCheckout.order.discountTotal)}</span>
                  </div>
                ) : null}
                {pendingCheckout.order.laborTotal > 0 ? (
                  <div className="flex justify-between text-ink-muted">
                    <span>Installation labor</span>
                    <span>{formatPaise(pendingCheckout.order.laborTotal)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-ink-muted">
                  <span>GST</span>
                  <span>{formatPaise(pendingCheckout.order.taxTotal)}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-2 text-base font-bold text-ink">
                  <span>Grand Total</span>
                  <span>{formatPaise(pendingCheckout.order.grandTotal)}</span>
                </div>
              </div>

              {paymentMessage ? (
                <div
                  className={[
                    "rounded-xl border p-3.5 text-xs space-y-1",
                    paymentMessage.variant === "danger"
                      ? "border-red-200 bg-danger-50 text-danger-800"
                      : paymentMessage.variant === "warning"
                        ? "border-amber-200 bg-amber-50 text-amber-900"
                        : "border-sky-200 bg-info-50 text-info-800",
                  ].join(" ")}
                >
                  <p className="font-semibold">{paymentMessage.title}</p>
                  <p>{paymentMessage.text}</p>
                </div>
              ) : null}

              {checkoutError ? (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-danger-50 p-3 text-xs text-danger-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{checkoutError}</span>
                </div>
              ) : null}

              {unverifiedPayment ? (
                <div className="space-y-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    className="w-full"
                    isLoading={isVerifying}
                    onClick={() => verifyPaymentWithServer(unverifiedPayment)}
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Retry Verification
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full"
                    disabled={isVerifying}
                    onClick={handleCheckOrderStatus}
                  >
                    Check Order Status
                  </Button>
                </div>
              ) : isHoldExpired ? (
                <div className="space-y-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    className="w-full"
                    onClick={handleCancelPendingHold}
                  >
                    Hold Expired — Refresh Checkout
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    className="w-full"
                    isLoading={isOpeningRazorpay || isVerifying}
                    onClick={() => openRazorpayModal(pendingCheckout)}
                  >
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    Pay {formatPaise(pendingCheckout.order.grandTotal)} with Razorpay
                  </Button>
                  <p className="flex items-center justify-center gap-1.5 text-[11px] text-ink-subtle">
                    <ShieldCheck className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                    Secured by Razorpay · Cart clears only after server confirmation
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
