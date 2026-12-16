import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { usePreferences } from "@/components/Preferences";
import { authErrorKey } from "@/lib/auth";

type RequestedRole = "patient" | "doctor" | "nurse";

const roles: { value: RequestedRole; label: string }[] = [
  { value: "patient", label: "مريضة" },
  { value: "doctor", label: "طبيب" },
  { value: "nurse", label: "ممرض/ة" },
];

export function SignUpForm() {
  const { t } = usePreferences();
  const [role, setRole] = useState<RequestedRole>("patient");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<{ role: RequestedRole; signedIn: boolean } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSubmitting(true);
    setError("");
    setCreated(null);

    const formData = new FormData(event.currentTarget);
    const fullName = String(formData.get("fullName") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: fullName,
            phone: phone || null,
            requested_role: role,
          },
        },
      });

      if (signUpError) {
        console.error("[SignUp]", signUpError);
        setError(t(authErrorKey(signUpError.message, "تعذر إنشاء الحساب.")));
        return;
      }

      // data.session is set when email confirmation is disabled: the user
      // is already signed in, so don't tell them to check their email.
      setCreated({ role, signedIn: !!data.session });
      form.reset();
      setRole("patient");
    } catch (signupError) {
      setError(t(authErrorKey(signupError instanceof Error ? signupError.message : "", "تعذر إنشاء الحساب.")));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6">
      <h2 className="text-xl font-semibold">{t("إنشاء حساب")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("أنشئ حساباً واختر نوعه للبدء.")}</p>

      <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm font-medium">
            {t("الاسم الكامل")}
            <input
              name="fullName"
              autoComplete="name"
              required
              className="w-full rounded-lg border bg-background px-3 py-2.5 font-normal"
            />
          </label>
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
            {t("رقم الهاتف (اختياري)")}
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              className="w-full rounded-lg border bg-background px-3 py-2.5 font-normal"
            />
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            {t("كلمة المرور")}
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={6}
              required
              className="w-full rounded-lg border bg-background px-3 py-2.5 font-normal"
            />
          </label>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">{t("نوع الحساب")}</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {roles.map((option) => (
              <label
                key={option.value}
                className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm ${
                  role === option.value ? "border-primary bg-primary/5" : "bg-background"
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value={option.value}
                  checked={role === option.value}
                  onChange={() => setRole(option.value)}
                  className="accent-primary"
                />
                {t(option.label)}
              </label>
            ))}
          </div>
        </fieldset>

        {role !== "patient" && (
          <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
            {t(
              "اختيار الطبيب أو التمريض يحفظ طلبك مع بيانات التسجيل فقط؛ لا تُمنح صلاحيات الكادر قبل إعداد وموافقة الأدمن.",
            )}
          </p>
        )}

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {created && (
          <p role="status" className="rounded-lg bg-muted p-3 text-sm">
            {created.role !== "patient"
              ? t(
                  "تم إنشاء الحساب وحفظ الدور المطلوب. لا تُفعّل صلاحيات الكادر إلا بعد إعداد وموافقة الأدمن.",
                )
              : created.signedIn
                ? t("تم إنشاء الحساب وتسجيل الدخول.")
                : t("تم إنشاء الحساب. تحقق من بريدك الإلكتروني لتأكيده.")}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? t("جاري إنشاء الحساب...") : t("إنشاء حساب")}
        </button>
      </form>
    </section>
  );
}
