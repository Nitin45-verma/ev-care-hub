import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { BRAND_NAME } from "../lib/shop";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../lib/api";
import { Button, Input, useToast } from "../components/ui";

export function LoginPage() {
  const { isAuthenticated, isBootstrapping, login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fromState = location.state?.from;
  const from =
    typeof fromState === "string"
      ? fromState
      : fromState
        ? `${fromState.pathname || "/"}${fromState.search || ""}`
        : "/";

  if (!isBootstrapping && isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  const validate = () => {
    const errors = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = "Enter a valid email address";
    }
    if (!password) {
      errors.password = "Password is required";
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
      const user = await login({ email: email.trim(), password });
      toast({
        title: `Welcome back, ${user.name.split(" ")[0]}`,
        variant: "success",
      });
      const destination =
        from !== "/" ? from : user.role === "admin" ? "/admin" : "/account";
      navigate(destination, { replace: true });
    } catch (error) {
      setFormError(getApiErrorMessage(error, "Invalid email or password."));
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
            <h1 className="text-xl font-bold text-navy">Sign in</h1>
            <p className="text-xs text-ink-muted">
              Access your {BRAND_NAME} account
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
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="aarav@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
            leftSlot={<Mail className="h-4 w-4" aria-hidden="true" />}
          />

          <Input
            label="Password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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
            Sign in
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-ink-muted">
          New to {BRAND_NAME}?{" "}
          <Link
            to="/register"
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
