import { createFileRoute, Link } from "@tanstack/react-router";
import { doctors, patients, services } from "@/data/clinic";
import { PreferencesBar, usePreferences } from "@/components/Preferences";
import { SignUpForm } from "@/components/SignUpForm";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "قسم النساء والتوليد — نظام الإدارة" },
    { name: "description", content: "نظام لإدارة قسم النساء والتوليد: الأطباء والتمريض والمرضى والأسعار." },
    { property: "og:title", content: "قسم النساء والتوليد — نظام الإدارة" },
    { property: "og:description", content: "واجهات للأدمن والدكتور والتمريض والمريضة." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Index,
});

const cards = [
  { to: "/admin", title: "الأدمن", desc: "الأطباء، التمريض، المرضى، الأسعار والإيرادات" },
  { to: "/doctor", title: "الدكتور", desc: "المواعيد، الحالات، وتفاصيل كل مريضة" },
  { to: "/nurse", title: "التمريض", desc: "المهام، العلامات الحيوية، والغرف" },
  { to: "/patient", title: "المريضة", desc: "ملفي، مواعيدي، والفواتير" },
] as const;

function Index() {
  const { language, t } = usePreferences();
  return (
    <div className="min-h-screen bg-hero">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
        <div className="flex justify-end"><PreferencesBar /></div>
        <div className="grid size-14 place-items-center rounded-full bg-primary text-2xl text-primary-foreground">♀</div>
        <h1 className="mt-6 text-4xl font-bold leading-tight sm:text-5xl">{t("قسم النساء والتوليد")}</h1>
        <p className="mt-3 max-w-xl text-lg text-muted-foreground">{t("نظام واحد يجمع الأطباء والتمريض والمرضى — المواعيد، الحالات، والأسعار في مكان واحد.")}</p>
        <div className="mt-6 flex gap-6 text-sm text-muted-foreground">
          <span><b className="text-foreground">{doctors.length}</b> {t("أطباء")}</span>
          <span><b className="text-foreground">{patients.length}</b> {t("مريضات حالياً")}</span>
          <span><b className="text-foreground">{services.length}</b> {t("خدمة بأسعار واضحة")}</span>
        </div>
        <div className="mt-8">
          <SignUpForm />
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {cards.map((c) => (
            <Link key={c.to} to={c.to} className="group rounded-2xl border bg-card p-6 shadow-soft transition hover:-translate-y-0.5 hover:border-primary">
              <div className="text-xl font-semibold group-hover:text-primary">{t(c.title)} {language === "ar" ? "←" : "→"}</div>
              <p className="mt-1 text-muted-foreground">{t(c.desc)}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
