import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { doctors, services } from "@/data/clinic";
import { fetchHomeCounts } from "@/lib/clinic-data";
import { PreferencesBar, usePreferences } from "@/components/Preferences";
import { Brand, BrandFooter } from "@/components/Brand";
import { SignUpForm } from "@/components/SignUpForm";
import { SignInForm } from "@/components/SignInForm";
import { roleHome, useAuth } from "@/lib/auth";

type HomeNotice = "sign-in-required" | "role-pending";

export const Route = createFileRoute("/")({
  // Set by requireRole/Shell when a logged-out visitor hits a role page,
  // so home can explain why they landed here instead of bouncing silently.
  validateSearch: (search: Record<string, unknown>): { notice?: HomeNotice | undefined } => ({
    notice:
      search["notice"] === "sign-in-required" || search["notice"] === "role-pending"
        ? search["notice"]
        : undefined,
  }),
  head: () => ({
    meta: [
      { title: "زهراء — رعاية متكاملة لصحة المرأة" },
      {
        name: "description",
        content:
          "ZAHRAA — Women's Health & Gynecology. Appointments, cases, and pricing for doctors, nursing, and patients in one place.",
      },
      { property: "og:title", content: "ZAHRAA — Women's Health & Gynecology" },
      {
        property: "og:description",
        content:
          "Women's health and gynecology care — appointments, cases, and pricing for doctors, nursing, and patients in one place.",
      },
      { property: "og:image", content: "https://motherly-clinic-compass.vercel.app/logo.svg" },
      { property: "og:url", content: "https://motherly-clinic-compass.vercel.app" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://motherly-clinic-compass.vercel.app/logo.svg" },
      { name: "twitter:title", content: "ZAHRAA — Women's Health & Gynecology" },
      {
        name: "twitter:description",
        content:
          "Women's health and gynecology care — appointments, cases, and pricing for doctors, nursing, and patients in one place.",
      },
      { property: "og:site_name", content: "ZAHRAA" },
      { property: "og:locale", content: "en_US" },
    ],
  }),
  component: Index,
});

// Titles/descriptions are Arabic dictionary keys for t(); English comes
// from Preferences.tsx. Passing English here leaves Arabic mode untranslated.
const cards = [
  {
    to: "/admin",
    title: "الأدمن",
    desc: "الأطباء، التمريض، المرضى، الأسعار والإيرادات",
    requiresAuth: true,
  },
  {
    to: "/doctor",
    title: "الدكتور",
    desc: "المواعيد، الحالات، وتفاصيل كل مريضة",
    requiresAuth: true,
  },
  { to: "/nurse", title: "التمريض", desc: "المهام، العلامات الحيوية، والغرف", requiresAuth: true },
  { to: "/patient", title: "المريضة", desc: "ملفي، مواعيدي، والفواتير", requiresAuth: true },
  {
    to: "/library",
    title: "المكتبة التوعوية",
    desc: "مقالات قصيرة في الحمل والولادة وصحة المرأة والفحوصات والمتابعة",
    requiresAuth: false,
  },
] as const;

function Index() {
  const { language, t } = usePreferences();
  const { session, role, loading, signOut } = useAuth();
  const { notice: searchNotice } = Route.useSearch();
  // Live doctor/service counts when signed in (RLS blocks anon reads);
  // logged-out visitors keep the static fallback counts.
  const countsQuery = useQuery({
    queryKey: ["clinic", "home-counts"],
    queryFn: fetchHomeCounts,
    enabled: !!session,
  });
  const doctorCount = countsQuery.data?.doctors ?? doctors.length;
  const serviceCount = countsQuery.data?.services ?? services.length;
  const [notice, setNotice] = useState<HomeNotice | null>(searchNotice ?? null);
  const [highlightSignIn, setHighlightSignIn] = useState(false);
  const noticeRef = useRef<HTMLDivElement>(null);

  // Arriving from a role-page redirect: show the notice and bring the
  // sign-in form into view.
  useEffect(() => {
    if (!searchNotice) return;
    setNotice(searchNotice);
    setHighlightSignIn(searchNotice === "sign-in-required");
    noticeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [searchNotice]);

  function handleCardClick(event: MouseEvent, requiresAuth: boolean) {
    // Logged-out visitors stay on this page (typed form text is preserved)
    // and get an explanation instead of a silent bounce. The link keeps
    // its real href, so open-in-new-tab still goes to the role page,
    // which redirects back here with ?notice=sign-in-required.
    if (!requiresAuth || loading || session) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
      return;
    event.preventDefault();
    setNotice("sign-in-required");
    setHighlightSignIn(true);
    document.getElementById("sign-in")?.scrollIntoView({ behavior: "smooth", block: "center" });
    document.getElementById("sign-in-email")?.focus({ preventScroll: true });
  }

  return (
    <div className="flex min-h-screen flex-col bg-hero">
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Brand />
          <nav className="flex gap-1" aria-label={t("الرئيسية")}>
            <Link
              to="/"
              aria-current="page"
              className="nav-grow whitespace-nowrap rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground"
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

        <div className="mt-10 flex flex-wrap items-center gap-6">
          <Link
            to="/"
            aria-label={`${t("زهراء")} — ${t("الرئيسية")}`}
            className="hover-grow rounded-3xl"
          >
            <img
              src="/logo.svg"
              alt="ZAHRAA | زهراء"
              width={512}
              height={560}
              decoding="async"
              className="h-36 w-auto rounded-3xl border bg-card object-contain p-2 shadow-soft sm:h-44"
            />
          </Link>
          <div className="min-w-64 flex-1">
            <p className="inline-block rounded-full border border-primary/30 bg-card px-3 py-1 text-xs font-bold uppercase tracking-widest text-primary">
              {t("رعاية متكاملة لصحة المرأة")}
            </p>
            <h1 className="mt-3 text-5xl font-extrabold leading-tight text-foreground sm:text-6xl">
              {t("زهراء")}
            </h1>
            <p className="mt-3 max-w-xl text-lg text-muted-foreground">
              {t(
                "نظام واحد يجمع الأطباء والتمريض والمرضى — المواعيد، الحالات، والأسعار في مكان واحد.",
              )}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-6 text-sm text-muted-foreground">
          <span>
            <b className="text-foreground">{doctorCount}</b> {t("الأطباء")}
          </span>
          <span>
            <b className="text-foreground">{serviceCount}</b> {t("خدمة بأسعار واضحة")}
          </span>
        </div>

        <div className="mt-8 space-y-6">
          {notice && (
            <div
              ref={noticeRef}
              role="alert"
              className="flex scroll-mt-6 items-start justify-between gap-3 rounded-2xl border border-primary/40 bg-primary/5 p-4 text-sm font-medium"
            >
              <p>
                {notice === "sign-in-required"
                  ? t("يرجى تسجيل الدخول أولاً للوصول إلى هذه الصفحة.")
                  : t("حسابك لا يملك صلاحية الوصول بعد. تواصل مع الأدمن لتفعيل دورك.")}
              </p>
              <button
                type="button"
                aria-label={t("إغلاق")}
                onClick={() => {
                  setNotice(null);
                  setHighlightSignIn(false);
                }}
                className="shrink-0 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
          )}

          {!loading && session ? (
            <section className="rounded-2xl border bg-card p-5 shadow-soft sm:p-6">
              <h2 className="text-xl font-semibold">{t("أنت مسجل الدخول بالفعل.")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{session.user.email}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {role && (
                  <Link
                    to={roleHome[role]}
                    className="btn-grow inline-block rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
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
              <SignInForm highlighted={highlightSignIn} />
              <SignUpForm />
            </>
          )}
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {cards.map((c) => (
            <Link
              key={c.to}
              to={c.to}
              onClick={(event) => handleCardClick(event, c.requiresAuth)}
              className="hover-grow group rounded-2xl border bg-card p-6 shadow-soft"
            >
              <div className="text-xl font-semibold group-hover:text-primary">
                {t(c.title)} {language === "ar" ? "←" : "→"}
              </div>
              <p className="mt-1 text-muted-foreground">{t(c.desc)}</p>
            </Link>
          ))}
        </div>
      </div>
      <BrandFooter />
    </div>
  );
}
