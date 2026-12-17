import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PreferencesBar, usePreferences } from "@/components/Preferences";
import { Brand } from "@/components/Brand";
import { FieldError, PasswordField, focusFirstInvalid } from "@/components/form-fields";
import { authErrorKey } from "@/lib/auth";
import {
  PASSWORD_MIN_LENGTH,
  validatePassword,
  validatePasswordConfirmation,
} from "@/lib/validation";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [{ title: "تعيين كلمة مرور جديدة — زهراء" }, { name: "robots", content: "noindex" }],
  }),
  component: ResetPasswordPage,
});

type FieldErrors = { password?: string | undefined; confirmPassword?: string | undefined };

function ResetPasswordPage() {
  const { t } = usePreferences();
  const navigate = useNavigate();
  // null = still checking for the recovery session from the email link.
  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!cancelled) setHasSession(!!data.session);
      })
      .catch(() => {
        if (!cancelled) setHasSession(false);
      });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) setHasSession(true);
    });
    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");

    const errors: FieldErrors = {
      password: validatePassword(password, { minLength: PASSWORD_MIN_LENGTH }) ?? undefined,
      confirmPassword: validatePasswordConfirmation(password, confirmPassword) ?? undefined,
    };
    setFieldErrors(errors);
    if (errors.password || errors.confirmPassword) {
      requestAnimationFrame(() => focusFirstInvalid(form));
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(t(authErrorKey(updateError, "تعذر تغيير كلمة المرور.")));
        return;
      }
      setDone(true);
      await supabase.auth.signOut();
      setTimeout(() => void navigate({ to: "/" }), 1500);
    } catch (updateError) {
      setError(t(authErrorKey(updateError as Error, "تعذر تغيير كلمة المرور.")));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-hero">
      <div className="mx-auto max-w-xl px-4 py-6 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Brand />
          <nav className="flex items-center gap-1" aria-label={t("الرئيسية")}>
            <Link
              to="/"
              className="nav-grow whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              {t("الرئيسية")}
            </Link>
            <Link
              to="/library"
              className="nav-grow whitespace-nowrap rounded-full px-4 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              {t("المكتبة التوعوية")}
            </Link>
          </nav>
          <PreferencesBar />
        </div>

        <section className="mt-8 rounded-2xl border bg-card p-5 shadow-soft sm:p-6">
          <h1 className="text-xl font-semibold">{t("تعيين كلمة مرور جديدة")}</h1>

          {done ? (
            <p role="status" className="mt-4 rounded-lg bg-muted p-3 text-sm">
              {t("تم تغيير كلمة المرور. يمكنك الآن تسجيل الدخول.")}
            </p>
          ) : hasSession === null ? (
            <p className="mt-4 text-sm text-muted-foreground">{t("جاري التحقق من الجلسة...")}</p>
          ) : !hasSession ? (
            <>
              <p role="alert" className="mt-4 text-sm text-destructive">
                {t("رابط الاستعادة غير صالح أو منتهي. اطلب رابطاً جديداً من صفحة تسجيل الدخول.")}
              </p>
              <Link
                to="/"
                className="btn-grow mt-4 inline-block rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
              >
                {t("تسجيل الدخول")}
              </Link>
            </>
          ) : (
            <form className="mt-5 space-y-4" onSubmit={handleSubmit} noValidate>
              <label className="block space-y-1.5 text-sm font-medium">
                {t("كلمة المرور الجديدة")}
                <PasswordField
                  name="password"
                  autoComplete="new-password"
                  minLength={PASSWORD_MIN_LENGTH}
                  required
                  error={fieldErrors.password}
                  errorId="reset-password-error"
                  aria-describedby={fieldErrors.password ? undefined : "reset-password-hint"}
                  onChange={() => setFieldErrors((prev) => ({ ...prev, password: undefined }))}
                />
                {fieldErrors.password ? (
                  <FieldError id="reset-password-error" message={fieldErrors.password} />
                ) : (
                  <span
                    id="reset-password-hint"
                    className="block text-xs font-normal text-muted-foreground"
                  >
                    {t("6 أحرف على الأقل.")}
                  </span>
                )}
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                {t("تأكيد كلمة المرور")}
                <PasswordField
                  name="confirmPassword"
                  autoComplete="new-password"
                  required
                  error={fieldErrors.confirmPassword}
                  errorId="reset-confirm-error"
                  onChange={() =>
                    setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }))
                  }
                />
                <FieldError id="reset-confirm-error" message={fieldErrors.confirmPassword} />
              </label>

              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? t("جاري الحفظ...") : t("حفظ كلمة المرور")}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
