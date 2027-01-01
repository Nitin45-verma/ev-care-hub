import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, Phone, User } from "lucide-react";
import { BRAND_NAME } from "../lib/shop";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../lib/api";
import { Button, Input, useToast } from "../components/ui";

export function RegisterPage() {
  const { isAuthenticated, isBootstrapping, register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isBootstrapping && isAuthenticated) {
    return <Navigate to="/account" replace />;
  }

  const updateField = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
  };

  const validate = () => {
    const errors = {};
    if (form.name.trim().length < 2) {
      errors.name = "Name must be at least 2 characters";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = "Enter a valid email address";
    }
    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) {
      errors.phone = "Phone must be a 10-digit Indian mobile number";
    }
    if (form.password.length < 8) {
      errors.password = "Password must be at least 8 characters";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      toast({
        title: "Account created",
        description: `Welcome to ${BRAND_NAME}, ${user.name.split(" ")[0]}.`,
        variant: "success",
      });
      navigate("/account", { replace: true });
    } catch (error) {
      setFormError(getApiErrorMessage(error, "Could not create account."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-4 sm:py-8">
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center gap-3">
          <div className="rounded-xl bg-white p-2">
            <img
              src="/brand/logo-full.png"
              alt={BRAND_NAME}
              className="h-20 w-auto object-contain"
            />
          </div>
          <div>
            <h1 className="text-xl font-bold text-navy">Create account</h1>
            <p className="text-xs text-ink-muted">
              Book EV service bays and order EV spare parts
            </p>
          </div>
        </div>

        {formError ? (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-danger-50 px-3.5 py-2.5 text-sm text-danger-700"
          >
            {formError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Input
            label="Full name"
            type="text"
            autoComplete="name"
            placeholder="Full name"
            value={form.name}
            onChange={updateField("name")}
            error={fieldErrors.name}
            leftSlot={<User className="h-4 w-4" aria-hidden="true" />}
          />

          <Input
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={updateField("email")}
            error={fieldErrors.email}
            leftSlot={<Mail className="h-4 w-4" aria-hidden="true" />}
          />

          <Input
            label="Mobile number"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="10-digit mobile number"
            value={form.phone}
            onChange={updateField("phone")}
            error={fieldErrors.phone}
            helperText="10-digit Indian mobile number"
            leftSlot={<Phone className="h-4 w-4" aria-hidden="true" />}
          />

          <Input
            label="Password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
            value={form.password}
            onChange={updateField("password")}
            error={fieldErrors.password}
            leftSlot={<Lock className="h-4 w-4" aria-hidden="true" />}
            rightSlot={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="rounded p-1 text-ink-subtle hover:text-ink cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            }
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            isLoading={isSubmitting}
          >
            Create account
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-ink-muted">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
