import { createFileRoute, Link } from "@tanstack/react-router";
import { doctors, patients, services } from "@/data/clinic";
import { PreferencesBar, usePreferences } from "@/components/Preferences";
import { SignUpForm } from "@/components/SignUpForm";
import { SignInForm } from "@/components/SignInForm";
import { roleHome, useAuth } from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Obstetrics & Gynecology — Management System" },
      {
        name: "description",
        content: "Motherly Clinic Compass — Interfaces for admin, doctor, nurse, and patient.",
      },
      { property: "og:title", content: "Obstetrics & Gynecology — Management System" },
      {
        property: "og:description",
        content: "Interfaces for admin, doctor, nurse, and patient.",
      },
      { property: "og:image", content: "https://motherly-clinic-compass.vercel.app/logo.png" },
      { property: "og:url", content: "https://motherly-clinic-compass.vercel.app" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://motherly-clinic-compass.vercel.app/logo.png" },
    ],
  }),
  component: Index,
});

const cards = [
  { to: "/admin", title: "Admin", desc: "Doctors, nursing, patients, pricing, and revenue" },
  { to: "/doctor", title: "Doctor", desc: "Appointments, cases, and individual patient details" },
  { to: "/nurse", title: "Nurse", desc: "Tasks, vital signs, and rooms" },
  { to: "/patient", title: "Patient", desc: "My profile, appointments, and invoices" },
  { to: "/library", title: "المكتبة التوعوية", desc: "مقالات قصيرة في الحمل والولادة وصحة المرأة والفحوصات والمتابعة" },
] as const;

function Index() {
  const { language, t } = usePreferences();
  const { session, role, loading, signOut } = useAuth();
  return (
    <div className="min-h-screen bg-hero">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
        <div className="flex justify-end">
          <PreferencesBar />
        </div>

        <img
          src="/logo.png"
          alt="Motherly Clinic Compass Logo"
          className="h-16 w-16 rounded-2xl border bg-card p-1.5 object-contain shadow-soft"
        />

        <h1 className="mt-6 text-4xl font-bold leading-tight sm:text-5xl">
          {t("Obstetrics & Gynecology")}
        </h1>
        <p className="mt-3 max-w-xl text-lg text-muted-foreground">
          {t(
            "One unified system bringing doctors, nurses, and patients together — appointments, cases, and pricing in one place."
          )}
        </p>

        <div className="mt-6 flex flex-wrap gap-6 text-sm text-muted-foreground">
          <span>
            <b className="text-foreground">{doctors.length}</b> {t("Doctors")}
          </span>
          <span>
            <b className="text-foreground">{patients.length}</b> {t("Active Patients")}
          </span>
          <span>
            <b className="text-foreground">{services.length}</b> {t("Clear-Priced Services")}
          </span>
        </div>

        <div className="mt-8 space-y-6">
          {!loading && session ? (
            <section className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6">
              <h2 className="text-xl font-semibold">{t("أنت مسجل الدخول بالفعل.")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{session.user.email}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {role && (
                  <Link
                    to={roleHome[role]}
                    className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
                  >
                    {t("صفحتي")}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="rounded-lg border px-5 py-2.5 text-sm font-semibold hover:bg-accent"
                >
                  {t("تسجيل الخروج")}
                </button>
              </div>
            </section>
          ) : (
            <>
              <SignInForm />
              <SignUpForm />
            </>
          )}
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {cards.map((c) => (
            <Link
              key={c.to}
              to={c.to}
              className="group rounded-2xl border bg-card p-6 shadow-soft transition hover:-translate-y-0.5 hover:border-primary"
            >
              <div className="text-xl font-semibold group-hover:text-primary">
                {t(c.title)} {language === "ar" ? "←" : "→"}
              </div>
              <p className="mt-1 text-muted-foreground">{t(c.desc)}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}