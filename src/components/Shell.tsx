import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { PreferencesBar, usePreferences } from "@/components/Preferences";
import { Brand, BrandFooter } from "@/components/Brand";
import { roleHome, useAuth, type AppRole } from "@/lib/auth";

const roles = [
  { to: "/admin", label: "الأدمن", role: "admin" },
  { to: "/doctor", label: "الدكتور", role: "doctor" },
  { to: "/nurse", label: "التمريض", role: "nurse" },
  { to: "/patient", label: "المريضة", role: "patient" },
] as const;

export function Shell({ title, subtitle, requiredRole, children }: { title: string; subtitle: string; requiredRole?: AppRole; children: ReactNode }) {
  const { t } = usePreferences();
  const { session, role, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const pathname = useLocation({ select: (location) => location.pathname });

  // Client-side gate for direct URL entry / refresh: the session lives in
  // browser storage, so beforeLoad cannot check it during SSR. Until the
  // check resolves we render a placeholder instead of page content.
  const required = requiredRole ?? (roles.find((r) => r.to === pathname)?.role as AppRole | undefined);
  const allowed =
    !loading && !!session && !!role && (role === "admin" || !required || role === required);

  useEffect(() => {
    if (loading) return;
    if (!session) {
      void navigate({ to: "/", search: { notice: "sign-in-required" } });
    } else if (!role) {
      void navigate({ to: "/", search: { notice: "role-pending" } });
    } else if (required && role !== "admin" && role !== required) {
      void navigate({ to: roleHome[role] });
    }
  }, [loading, session, role, required, navigate]);

  const visibleRoles = roles.filter((r) => role === "admin" || r.role === role);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-3">
            <Brand />
            <div className="sm:hidden"><PreferencesBar /></div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav className="flex gap-1 overflow-x-auto" aria-label={t("الرئيسية")}>
              <Link to="/" className="nav-grow whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold text-muted-foreground hover:bg-accent hover:text-foreground">{t("الرئيسية")}</Link>
              <Link to="/library" className="nav-grow whitespace-nowrap rounded-full px-4 py-1.5 text-sm text-muted-foreground hover:bg-accent"
                activeProps={{ className: "bg-primary !text-primary-foreground" }}>{t("المكتبة التوعوية")}</Link>
              {visibleRoles.map((r) => (
                <Link key={r.to} to={r.to} className="nav-grow whitespace-nowrap rounded-full px-4 py-1.5 text-sm text-muted-foreground hover:bg-accent"
                  activeProps={{ className: "bg-primary !text-primary-foreground" }}>{t(r.label)}</Link>
              ))}
            </nav>
            {session && (
              <button
                type="button"
                className="whitespace-nowrap rounded-full border px-4 py-1.5 text-sm hover:bg-accent"
                onClick={() => void signOut().then(() => navigate({ to: "/" }))}
              >
                {t("تسجيل الخروج")}
              </button>
            )}
            <div className="hidden sm:block"><PreferencesBar /></div>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-bold sm:text-3xl">{t(title)}</h1>
        <p className="mt-1 text-muted-foreground">{t(subtitle)}</p>
        <div className="mt-6 space-y-6">
          {allowed ? children : <p className="text-muted-foreground">{t("جاري التحقق من الجلسة...")}</p>}
        </div>
      </main>
      <BrandFooter />
    </div>
  );
}

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  const { t } = usePreferences();
  return (
    <section className="rounded-2xl border bg-card p-5 shadow-soft">
      <h2 className="mb-4 text-lg font-semibold">{t(title)}</h2>
      {children}
    </section>
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  const { t } = usePreferences();
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-soft">
      <div className="text-sm text-muted-foreground">{t(label)}</div>
      <div className="mt-1 text-2xl font-bold text-primary">{value}</div>
    </div>
  );
}

export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  const { t } = usePreferences();
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="border-b text-start text-muted-foreground">{head.map((h) => <th key={h} className="p-2 font-medium">{t(h)}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b last:border-0">{r.map((c, j) => <td key={j} className="p-2">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function Pill({ children }: { children: ReactNode }) {
  const { t } = usePreferences();
  return <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">{typeof children === "string" ? t(children) : children}</span>;
}
