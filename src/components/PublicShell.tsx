import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { PreferencesBar, usePreferences } from "@/components/Preferences";
import { Brand, BrandFooter } from "@/components/Brand";
import { roleHome, useAuth } from "@/lib/auth";

/** Header/layout for public pages (library) — same identity as Shell, no auth gate. */
export function PublicShell({
  title,
  subtitle,
  translate = true,
  children,
}: {
  title: string;
  subtitle: string;
  /** Set false when title/subtitle are already localized (article content). */
  translate?: boolean;
  children: ReactNode;
}) {
  const { t } = usePreferences();
  const { session, role } = useAuth();
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-3">
            <Brand />
            <div className="sm:hidden">
              <PreferencesBar />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <nav className="flex gap-1 overflow-x-auto" aria-label={t("الرئيسية")}>
              <Link
                to="/"
                className="nav-grow whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                {t("الرئيسية")}
              </Link>
              <Link
                to="/library"
                className="nav-grow whitespace-nowrap rounded-full px-4 py-1.5 text-sm text-muted-foreground hover:bg-accent"
                activeProps={{ className: "bg-primary !text-primary-foreground" }}
              >
                {t("المكتبة التوعوية")}
              </Link>
              {session && role ? (
                <Link
                  to={roleHome[role]}
                  className="nav-grow whitespace-nowrap rounded-full px-4 py-1.5 text-sm text-muted-foreground hover:bg-accent"
                >
                  {t("صفحتي")}
                </Link>
              ) : (
                <Link
                  to="/"
                  className="nav-grow whitespace-nowrap rounded-full px-4 py-1.5 text-sm text-muted-foreground hover:bg-accent"
                >
                  {t("تسجيل الدخول")}
                </Link>
              )}
            </nav>
            <div className="hidden sm:block">
              <PreferencesBar />
            </div>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-bold sm:text-3xl">{translate ? t(title) : title}</h1>
        <p className="mt-1 text-muted-foreground">{translate ? t(subtitle) : subtitle}</p>
        <div className="mt-6 space-y-6">{children}</div>
      </main>
      <BrandFooter />
    </div>
  );
}
