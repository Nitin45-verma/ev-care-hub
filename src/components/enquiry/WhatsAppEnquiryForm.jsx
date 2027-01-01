import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  MessageCircle,
  Phone,
  RotateCcw,
} from "lucide-react";
import { api } from "../../lib/api";
import {
  BRAND_NAME,
  formatIndianPhone,
  toTelHref,
  toWhatsAppHref,
} from "../../lib/shop";
import { Button, Input } from "../ui";

const INTEREST_OPTIONS = ["Scooter", "Service", "Spare Part", "Other"];
const MAX_MESSAGE_LENGTH = 300;
const INDIAN_MOBILE_RE = /^[6-9]\d{9}$/;

function buildEnquiryMessage({ name, phone, interest, scooterModel, message }) {
  const lines = [
    `Hello ${BRAND_NAME},`,
    "",
    `*New Enquiry*`,
    `Name: ${name}`,
    `Phone: ${phone}`,
    `Interest: ${interest}`,
  ];
  if (scooterModel) {
    lines.push(`Scooter Model: ${scooterModel}`);
  }
  if (message) {
    lines.push(`Message: ${message}`);
  }
  return lines.join("\n");
}

function openWhatsAppUrl(url) {
  // Using a synchronous anchor click in the submit gesture minimizes popup blocking on mobile browsers.
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function WhatsAppEnquiryForm({
  idPrefix = "wa-enquiry",
  title,
  description,
  compact = false,
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [interest, setInterest] = useState(INTEREST_OPTIONS[0]);
  const [scooterModel, setScooterModel] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState({});
  const [submittedHref, setSubmittedHref] = useState("");

  const { data: settings } = useQuery({
    queryKey: ["public-settings"],
    queryFn: async () => {
      const res = await api.get("/settings");
      return res.data?.data?.settings ?? null;
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const primaryPhone = settings?.phone ? String(settings.phone).trim() : "";
  const telHref = toTelHref(primaryPhone);

  const validate = () => {
    const nextErrors = {};
    const trimmedName = name.trim();
    const cleanedPhone = phone.replace(/\D/g, "");

    if (trimmedName.length < 2) {
      nextErrors.name = "Please enter your name (at least 2 characters).";
    }
    if (!INDIAN_MOBILE_RE.test(cleanedPhone)) {
      nextErrors.phone = "Enter a valid 10-digit Indian mobile number.";
    }
    if (!INTEREST_OPTIONS.includes(interest)) {
      nextErrors.interest = "Please select an option.";
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      nextErrors.message = `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0
      ? {
          name: trimmedName,
          phone: cleanedPhone,
          interest,
          scooterModel: scooterModel.trim(),
          message: message.trim(),
        }
      : null;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const valid = validate();
    if (!valid) return;

    if (!primaryPhone) {
      setErrors({
        form: "Shop WhatsApp number is not configured yet. Please check back soon.",
      });
      return;
    }

    const text = buildEnquiryMessage(valid);
    const waHref = toWhatsAppHref(primaryPhone, text);
    setSubmittedHref(waHref);
    openWhatsAppUrl(waHref);
  };

  const handleReset = () => {
    setSubmittedHref("");
    setErrors({});
  };

  if (submittedHref) {
    return (
      <div
        className={[
          "space-y-4 rounded-2xl border border-emerald-200 bg-success-50 text-center",
          compact ? "p-4" : "p-6 sm:p-8",
        ].join(" ")}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-success-700 shadow-sm">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="font-display text-lg font-bold text-navy">
            Press Send in WhatsApp to complete your enquiry
          </h3>
          <p className="text-sm text-ink-muted">
            Your message is prefilled for our team. Tap Send inside WhatsApp to start the chat.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <a
            href={submittedHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto"
          >
            <Button variant="accent" size="md" className="min-h-11 w-full">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Open WhatsApp again
            </Button>
          </a>

          {telHref ? (
            <a href={telHref} className="w-full sm:w-auto">
              <Button variant="outline" size="md" className="min-h-11 w-full">
                <Phone className="h-4 w-4 text-brand-600" aria-hidden="true" />
                Call {formatIndianPhone(primaryPhone)}
              </Button>
            </a>
          ) : null}
        </div>

        <div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-brand-600 underline hover:text-brand-700 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Edit enquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {title || description ? (
        <div className="space-y-1">
          {title ? (
            <h2 className="font-display text-xl font-bold text-navy sm:text-2xl">
              {title}
            </h2>
          ) : null}
          {description ? (
            <p className="text-sm text-ink-muted">{description}</p>
          ) : null}
        </div>
      ) : null}

      {errors.form ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-danger-50 p-3 text-xs font-medium text-danger-700 sm:text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errors.form}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          id={`${idPrefix}-name`}
          label="Name"
          type="text"
          required
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
          }}
          error={errors.name}
          placeholder="Your full name"
          maxLength={80}
        />

        <Input
          id={`${idPrefix}-phone`}
          label="Phone"
          type="tel"
          inputMode="numeric"
          required
          value={phone}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
            setPhone(digits);
            if (errors.phone) {
              setErrors((prev) => ({ ...prev, phone: undefined }));
            }
          }}
          error={errors.phone}
          placeholder="10-digit mobile number"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${idPrefix}-interest`}
            className="mb-1.5 block text-sm font-medium text-ink"
          >
            Interest
          </label>
          <select
            id={`${idPrefix}-interest`}
            value={interest}
            onChange={(e) => {
              setInterest(e.target.value);
              if (errors.interest) {
                setErrors((prev) => ({ ...prev, interest: undefined }));
              }
            }}
            className="h-11 w-full rounded-lg border border-border-strong bg-surface px-3 text-sm text-ink focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
          >
            {INTEREST_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          {errors.interest ? (
            <p className="mt-1 text-xs font-medium text-danger-600">
              {errors.interest}
            </p>
          ) : null}
        </div>

        <Input
          id={`${idPrefix}-scooter-model`}
          label="Scooter model (optional)"
          type="text"
          value={scooterModel}
          onChange={(e) => setScooterModel(e.target.value)}
          placeholder="e.g. Gen 2 S1 Pro"
          maxLength={80}
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor={`${idPrefix}-message`}
            className="block text-sm font-medium text-ink"
          >
            Message (optional)
          </label>
          <span className="text-xs text-ink-subtle tabular-nums">
            {message.length}/{MAX_MESSAGE_LENGTH}
          </span>
        </div>
        <textarea
          id={`${idPrefix}-message`}
          rows={compact ? 3 : 4}
          maxLength={MAX_MESSAGE_LENGTH}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            if (errors.message) {
              setErrors((prev) => ({ ...prev, message: undefined }));
            }
          }}
          placeholder="Tell us what you need help with..."
          className="w-full rounded-lg border border-border-strong bg-surface p-3 text-sm text-ink placeholder:text-ink-subtle focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
        />
        {errors.message ? (
          <p className="mt-1 text-xs font-medium text-danger-600">
            {errors.message}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <Button type="submit" variant="accent" size="lg" className="min-h-11 w-full sm:w-auto">
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          Send on WhatsApp
        </Button>

        {telHref ? (
          <a href={telHref} className="w-full sm:w-auto">
            <Button variant="outline" size="lg" className="min-h-11 w-full">
              <Phone className="h-4 w-4 text-brand-600" aria-hidden="true" />
              Call {formatIndianPhone(primaryPhone)}
            </Button>
          </a>
        ) : null}
      </div>
    </form>
  );
}
