import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Bike,
  Calendar,
  CheckCircle2,
  MessageCircle,
  Phone,
  RotateCcw,
  Send,
} from "lucide-react";
import { api, getApiErrorMessage } from "../lib/api";
import { formatPaise } from "../lib/format";
import { getKolkataTodayIso } from "../lib/date";
import { getFadeUpVariants } from "../lib/motion";
import {
  ENQUIRY_TYPE_LABELS,
  ENQUIRY_TYPES,
  SCOOTER_AVAILABILITY_LABELS,
  SCOOTER_AVAILABILITY_VARIANTS,
  SCOOTER_IMAGE_FALLBACK,
  getScooterImageUrl,
} from "../lib/scooters";
import {
  formatIndianPhone,
  toTelHref,
  toWhatsAppHref,
} from "../lib/shop";
import { useAuth } from "../context/AuthContext";
import { Badge, Button, Input, Skeleton, useToast } from "../components/ui";

export function ScooterDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const prefersReducedMotion = useReducedMotion();
  const fadeUp = getFadeUpVariants(prefersReducedMotion);
  const formSectionRef = useRef(null);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedColour, setSelectedColour] = useState("");

  const [enquiryType, setEnquiryType] = useState("TEST_RIDE");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [submittedEnquiry, setSubmittedEnquiry] = useState(null);

  const todayIso = getKolkataTodayIso();

  const { data: settings } = useQuery({
    queryKey: ["public-settings"],
    queryFn: async () => {
      const res = await api.get("/settings");
      return res.data?.data?.settings ?? null;
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const {
    data: scooter,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["scooter-detail", slug],
    queryFn: async () => {
      const res = await api.get(`/scooters/${slug}`);
      return res.data?.data?.scooter ?? null;
    },
    enabled: Boolean(slug),
    retry: 1,
  });

  useEffect(() => {
    setActiveImageIdx(0);
    setSubmittedEnquiry(null);
    setFormError("");
    if (scooter?.colours?.length > 0) {
      setSelectedColour(scooter.colours[0]);
    } else {
      setSelectedColour("");
    }
  }, [scooter]);

  useEffect(() => {
    if (user) {
      if (!name && user.name) setName(user.name);
      if (!phone && user.phone) setPhone(user.phone);
    }
  }, [user, name, phone]);

  const submitMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post("/enquiries", payload);
      return res.data?.data?.enquiry;
    },
    onSuccess: (enquiry) => {
      setSubmittedEnquiry(enquiry);
      setFormError("");
      setMessage("");
      toast({
        title:
          enquiry?.type === "TEST_RIDE"
            ? "Test ride requested"
            : "Enquiry submitted",
        description: "Our team will contact you shortly.",
        variant: "success",
      });
    },
    onError: (err) => {
      const msg = getApiErrorMessage(err, "Could not submit your request.");
      setFormError(msg);
    },
  });

  const scrollToForm = (type) => {
    setEnquiryType(type);
    setSubmittedEnquiry(null);
    setFormError("");
    formSectionRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError("");

    const trimmedName = name.trim();
    const cleanedPhone = phone.replace(/\D/g, "");

    if (trimmedName.length < 2) {
      setFormError("Please enter your name (at least 2 characters).");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanedPhone)) {
      setFormError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (enquiryType === "TEST_RIDE" && !preferredDate) {
      setFormError("Please select a preferred date for your test ride.");
      return;
    }

    const colourNote = selectedColour ? `Preferred colour: ${selectedColour}. ` : "";
    const combinedMessage = `${colourNote}${message.trim()}`.trim();

    submitMutation.mutate({
      type: enquiryType,
      name: trimmedName,
      phone: cleanedPhone,
      scooterId: scooter?.id || scooter?._id,
      preferredDate: enquiryType === "TEST_RIDE" ? preferredDate : null,
      message: combinedMessage,
    });
  };

  const primaryPhone = settings?.phone || "";
  const telHref = toTelHref(primaryPhone);

  if (isLoading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-5 w-44" />
        <div className="grid gap-8 lg:grid-cols-12">
          <Skeleton className="aspect-[4/3] w-full rounded-2xl lg:col-span-7" />
          <div className="space-y-4 lg:col-span-5">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !scooter) {
    return (
      <div className="space-y-4 rounded-2xl border border-red-200 bg-danger-50 p-8 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-danger-600 shadow-sm">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="font-display text-xl font-bold text-navy">
          Scooter not found
        </h1>
        <p className="text-sm text-ink-muted">
          {getApiErrorMessage(error, "This scooter model could not be loaded.")}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </Button>
          <Link to="/scooters">
            <Button variant="primary" size="sm">
              Back to Scooters
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const images = Array.isArray(scooter.images) ? scooter.images : [];
  const activeUrl = images[activeImageIdx]?.url;
  const mainImageSrc = getScooterImageUrl(activeUrl, "tr=w-1000,f-auto,q-85");
  const colours = Array.isArray(scooter.colours) ? scooter.colours : [];
  const availLabel =
    SCOOTER_AVAILABILITY_LABELS[scooter.availability] || "In Stock";
  const availVariant =
    SCOOTER_AVAILABILITY_VARIANTS[scooter.availability] || "success";
  const whatsappHref = toWhatsAppHref(
    primaryPhone,
    `Hello ElectroFix EV Care, I would like to enquire about ${scooter.name} (${scooter.brand}).`
  );

  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="visible"
      className="space-y-10"
    >
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm">
        <Link
          to="/scooters"
          className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All Scooters
        </Link>
        <span className="text-ink-subtle">/</span>
        <span className="font-semibold text-navy">{scooter.name}</span>
      </nav>

      {/* Top Product Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Image Gallery */}
        <div className="space-y-3 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-border bg-surface p-3 shadow-card sm:p-4">
            <img
              src={mainImageSrc}
              alt={scooter.name}
              onError={(e) => {
                if (e.currentTarget.src !== SCOOTER_IMAGE_FALLBACK) {
                  e.currentTarget.src = SCOOTER_IMAGE_FALLBACK;
                }
              }}
              className="aspect-[4/3] w-full rounded-xl object-cover"
            />
          </div>

          {images.length > 1 ? (
            <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
              {images.map((img, idx) => {
                const isActive = idx === activeImageIdx;
                return (
                  <button
                    key={img.fileId || img.url || idx}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={[
                      "overflow-hidden rounded-xl border bg-surface p-1 transition-all",
                      isActive
                        ? "border-2 border-brand-600 ring-2 ring-brand-600/20"
                        : "border-border hover:border-brand-600",
                    ].join(" ")}
                  >
                    <img
                      src={getScooterImageUrl(img.url, "tr=w-300,f-auto,q-80")}
                      alt={`${scooter.name} view ${idx + 1}`}
                      onError={(e) => {
                        if (e.currentTarget.src !== SCOOTER_IMAGE_FALLBACK) {
                          e.currentTarget.src = SCOOTER_IMAGE_FALLBACK;
                        }
                      }}
                      className="aspect-[4/3] w-full rounded-lg object-cover"
                    />
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        {/* Right: Info, Colours, Actions */}
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={availVariant}>{availLabel}</Badge>
              <span className="text-xs font-semibold uppercase tracking-wide text-brand-600">
                {scooter.brand}
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold text-navy sm:text-3xl">
              {scooter.name}
            </h1>
            {scooter.description ? (
              <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
                {scooter.description}
              </p>
            ) : null}
          </div>

          <div className="border-y border-border py-4">
            <span className="block text-xs text-ink-muted">Price</span>
            <span className="font-display text-3xl font-bold text-navy tabular-nums">
              {formatPaise(scooter.price)}
            </span>
            <p className="mt-1 text-xs text-ink-subtle">
              Showroom booking via test ride or enquiry. No online payment required.
            </p>
          </div>

          {colours.length > 0 ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-navy">Available Colours</span>
                {selectedColour ? (
                  <span className="font-medium text-brand-600">
                    {selectedColour}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                {colours.map((colour) => {
                  const isSelected = colour === selectedColour;
                  return (
                    <button
                      key={colour}
                      type="button"
                      onClick={() => setSelectedColour(colour)}
                      className={[
                        "rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all",
                        isSelected
                          ? "border-brand-600 bg-surface-tint text-navy ring-2 ring-brand-600/20"
                          : "border-border bg-surface text-ink-muted hover:border-brand-600 hover:text-navy",
                      ].join(" ")}
                    >
                      {colour}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="space-y-3 pt-1">
            <Button
              variant="accent"
              size="lg"
              className="w-full"
              onClick={() => scrollToForm("TEST_RIDE")}
            >
              <Bike className="h-5 w-5" aria-hidden="true" />
              Book Test Ride
            </Button>

            {telHref || whatsappHref ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full"
                  >
                    <Button variant="primary" size="md" className="w-full">
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      WhatsApp
                    </Button>
                  </a>
                ) : null}

                {telHref ? (
                  <a href={telHref} className="w-full">
                    <Button variant="outline" size="md" className="w-full">
                      <Phone className="h-4 w-4 text-brand-600" aria-hidden="true" />
                      Call {formatIndianPhone(primaryPhone)}
                    </Button>
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Technical Specifications Table */}
      <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
        <div className="border-b border-border px-5 py-4 sm:px-6">
          <h2 className="font-display text-lg font-bold text-navy sm:text-xl">
            Technical Specifications
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <tbody className="divide-y divide-border text-sm">
              <tr>
                <th scope="row" className="w-2/5 px-5 py-3.5 font-semibold text-ink-muted sm:w-1/3 sm:px-6">
                  Brand
                </th>
                <td className="px-5 py-3.5 font-medium text-navy sm:px-6">
                  {scooter.brand}
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-5 py-3.5 font-semibold text-ink-muted sm:px-6">
                  Range
                </th>
                <td className="px-5 py-3.5 font-semibold text-navy tabular-nums sm:px-6">
                  {scooter.rangeKm} km
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-5 py-3.5 font-semibold text-ink-muted sm:px-6">
                  Top Speed
                </th>
                <td className="px-5 py-3.5 font-semibold text-navy tabular-nums sm:px-6">
                  {scooter.topSpeed} km/h
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-5 py-3.5 font-semibold text-ink-muted sm:px-6">
                  Battery
                </th>
                <td className="px-5 py-3.5 text-navy sm:px-6">
                  {scooter.battery}
                </td>
              </tr>
              <tr>
                <th scope="row" className="px-5 py-3.5 font-semibold text-ink-muted sm:px-6">
                  Charging Time
                </th>
                <td className="px-5 py-3.5 font-semibold text-navy tabular-nums sm:px-6">
                  {scooter.chargingHours} hours
                </td>
              </tr>
              {colours.length > 0 ? (
                <tr>
                  <th scope="row" className="px-5 py-3.5 font-semibold text-ink-muted sm:px-6">
                    Colours
                  </th>
                  <td className="px-5 py-3.5 text-navy sm:px-6">
                    {colours.join(", ")}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      {/* Test Ride & Enquiry Form */}
      <section
        ref={formSectionRef}
        id="enquiry-form"
        className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-8"
      >
        <div className="mx-auto max-w-2xl space-y-6">
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-bold text-navy sm:text-2xl">
              Book a Test Ride or Send an Enquiry
            </h2>
            <p className="text-sm text-ink-muted">
              Request a test ride slot or ask about availability and pricing for{" "}
              <span className="font-semibold text-navy">{scooter.name}</span>.
            </p>
          </div>

          {/* Type toggle */}
          <div
            className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-canvas p-1.5"
            role="tablist"
            aria-label="Request type"
          >
            {ENQUIRY_TYPES.map((typeKey) => {
              const active = enquiryType === typeKey;
              return (
                <button
                  key={typeKey}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setEnquiryType(typeKey);
                    setFormError("");
                  }}
                  className={[
                    "rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm",
                    active
                      ? "bg-navy text-white shadow-sm"
                      : "text-ink-muted hover:text-navy",
                  ].join(" ")}
                >
                  {ENQUIRY_TYPE_LABELS[typeKey]}
                </button>
              );
            })}
          </div>

          {submittedEnquiry ? (
            <div className="space-y-4 rounded-2xl border border-emerald-200 bg-success-50 p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-success-700 shadow-sm">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-lg font-bold text-navy">
                  {submittedEnquiry.type === "TEST_RIDE"
                    ? "Test Ride Request Received"
                    : "Enquiry Received"}
                </h3>
                <p className="text-sm text-ink-muted">
                  Thank you, {submittedEnquiry.name}. Our team will contact you on{" "}
                  <span className="font-semibold text-navy tabular-nums">
                    {formatIndianPhone(submittedEnquiry.phone)}
                  </span>
                  {submittedEnquiry.preferredDate
                    ? ` regarding ${submittedEnquiry.preferredDate}`
                    : ""}
                  .
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSubmittedEnquiry(null)}
              >
                Submit another request
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {formError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-danger-50 p-3 text-sm text-danger-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Your Name"
                  id="enquiry-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                />

                <Input
                  label="Mobile Number"
                  id="enquiry-phone"
                  type="tel"
                  inputMode="numeric"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                />
              </div>

              {enquiryType === "TEST_RIDE" ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="enquiry-date"
                    className="block text-sm font-medium text-ink"
                  >
                    Preferred Test Ride Date
                  </label>
                  <div className="relative">
                    <Calendar
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                      aria-hidden="true"
                    />
                    <input
                      id="enquiry-date"
                      type="date"
                      required
                      min={todayIso}
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="h-11 w-full rounded-xl border border-border-strong bg-surface pl-10 pr-3 text-sm text-navy focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
                    />
                  </div>
                </div>
              ) : null}

              <div className="space-y-1.5">
                <label
                  htmlFor="enquiry-message"
                  className="block text-sm font-medium text-ink"
                >
                  Message (optional)
                </label>
                <textarea
                  id="enquiry-message"
                  rows={3}
                  maxLength={1000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    enquiryType === "TEST_RIDE"
                      ? "Preferred time or any questions before your ride..."
                      : "Ask about availability, variants, or showroom visit..."
                  }
                  className="w-full rounded-xl border border-border-strong bg-surface p-3 text-sm text-navy placeholder:text-ink-subtle focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
                />
              </div>

              <Button
                type="submit"
                variant="accent"
                size="lg"
                isLoading={submitMutation.isPending}
                className="w-full sm:w-auto"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {enquiryType === "TEST_RIDE"
                  ? "Request Test Ride"
                  : "Send Enquiry"}
              </Button>
            </form>
          )}
        </div>
      </section>
    </motion.div>
  );
}
