import { useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { usePreferences } from "@/components/Preferences";
import { authErrorKey, fetchRole, roleHome } from "@/lib/auth";

export function SignInForm() {
  const { t } = usePreferences();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) {
        setError(t(authErrorKey(signInError.message, "تعذر تسجيل الدخول.")));
        return;
      }
      const role = data.user ? await fetchRole(data.user.id) : null;
      await navigate({ to: role ? roleHome[role] : "/" });
    } catch (signInError) {
      setError(
        t(
          authErrorKey(
            signInError instanceof Error ? signInError.message : "",
            "تعذر تسجيل الدخول.",
          ),
        ),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6">
      <h2 className="text-xl font-semibold">{t("تسجيل الدخول")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("أدخل بريدك وكلمة المرور للوصول إلى صفحتك.")}
      </p>

      <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium">
            {t("البريد الإلكتروني")}
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              className="w-full rounded-lg border bg-background px-3 py-2.5 font-normal"
            />
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            {t("كلمة المرور")}
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="w-full rounded-lg border bg-background px-3 py-2.5 font-normal"
            />
          </label>
        </div>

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
          {submitting ? t("جاري تسجيل الدخول...") : t("تسجيل الدخول")}
        </button>
      </form>
    </section>
  );
}
