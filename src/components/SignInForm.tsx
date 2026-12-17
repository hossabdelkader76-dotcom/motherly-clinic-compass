import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { usePreferences } from "@/components/Preferences";
import {
  FieldError,
  PasswordField,
  focusFirstInvalid,
  inputClassName,
} from "@/components/form-fields";
import { authErrorKey, fetchRole, roleHome } from "@/lib/auth";
import { validateEmail, validatePassword } from "@/lib/validation";

type FieldErrors = { email?: string | undefined; password?: string | undefined };

export function SignInForm({ highlighted = false }: { highlighted?: boolean }) {
  const { t } = usePreferences();
  const navigate = useNavigate();
  const emailRef = useRef<HTMLInputElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function clearFieldError(field: keyof FieldErrors) {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    const errors: FieldErrors = {
      email: validateEmail(email) ?? undefined,
      password: validatePassword(password) ?? undefined,
    };
    setFieldErrors(errors);
    if (errors.email || errors.password) {
      requestAnimationFrame(() => focusFirstInvalid(form));
      return;
    }

    setSubmitting(true);
    setError("");
    setNotice("");

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) {
        setError(t(authErrorKey(signInError, "تعذر تسجيل الدخول.")));
        return;
      }
      const role = data.user ? await fetchRole(data.user.id) : null;
      await navigate({ to: role ? roleHome[role] : "/" });
    } catch (signInError) {
      setError(t(authErrorKey(signInError as Error, "تعذر تسجيل الدخول.")));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotPassword() {
    const email = emailRef.current?.value.trim() ?? "";
    const emailError = validateEmail(email);
    if (emailError) {
      setFieldErrors((prev) => ({ ...prev, email: emailError }));
      emailRef.current?.focus();
      return;
    }
    setResetting(true);
    setError("");
    setNotice("");
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (resetError) {
        setError(t(authErrorKey(resetError, "تعذر إرسال رابط الاستعادة. حاول مرة أخرى لاحقاً.")));
        return;
      }
      // Same message whether or not the account exists.
      setNotice(t("إذا كان هذا البريد مسجلاً، ستصلك رسالة فيها رابط لاستعادة كلمة المرور."));
    } catch (resetError) {
      setError(
        t(authErrorKey(resetError as Error, "تعذر إرسال رابط الاستعادة. حاول مرة أخرى لاحقاً.")),
      );
    } finally {
      setResetting(false);
    }
  }

  return (
    <section
      id="sign-in"
      className={`scroll-mt-6 rounded-2xl border bg-card p-5 shadow-soft transition sm:p-6 ${
        highlighted ? "border-primary ring-2 ring-primary/40" : ""
      }`}
    >
      <h2 className="text-xl font-semibold">{t("تسجيل الدخول")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("أدخل بريدك وكلمة المرور للوصول إلى صفحتك.")}
      </p>

      <form className="mt-5 space-y-4" onSubmit={handleSubmit} noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium">
            {t("البريد الإلكتروني")}
            <input
              ref={emailRef}
              id="sign-in-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              aria-invalid={!!fieldErrors.email}
              aria-describedby={fieldErrors.email ? "sign-in-email-error" : undefined}
              onChange={() => clearFieldError("email")}
              className={inputClassName}
            />
            <FieldError id="sign-in-email-error" message={fieldErrors.email} />
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            {t("كلمة المرور")}
            <PasswordField
              name="password"
              autoComplete="current-password"
              required
              error={fieldErrors.password}
              errorId="sign-in-password-error"
              onChange={() => clearFieldError("password")}
            />
            <FieldError id="sign-in-password-error" message={fieldErrors.password} />
          </label>
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="rounded-lg bg-muted p-3 text-sm">
            {notice}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? t("جاري تسجيل الدخول...") : t("تسجيل الدخول")}
          </button>
          <button
            type="button"
            onClick={() => void handleForgotPassword()}
            disabled={resetting}
            className="text-sm font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-60"
          >
            {resetting ? t("جاري إرسال رابط الاستعادة...") : t("نسيت كلمة المرور؟")}
          </button>
        </div>
      </form>
    </section>
  );
}
