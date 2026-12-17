import { Link } from "@tanstack/react-router";
import { usePreferences } from "@/components/Preferences";

/** Zahraa brand lockup: flower icon + wordmark + tagline. */
export function Brand({ compact = false }: { compact?: boolean }) {
  const { t } = usePreferences();
  return (
    <Link
      to="/"
      className="btn-grow flex items-center gap-2.5 rounded-xl"
      aria-label={`${t("زهراء")} — ${t("الرئيسية")}`}
    >
      <img
        src="/logo-icon.svg"
        alt=""
        width={44}
        height={44}
        decoding="async"
        className="size-11 shrink-0 rounded-xl border bg-card object-contain shadow-soft"
      />
      <span className="leading-tight">
        <span className="block text-lg font-extrabold tracking-wide text-foreground">
          {t("زهراء")}
        </span>
        {!compact && (
          <span className="block text-xs font-medium text-primary">
            {t("رعاية متكاملة لصحة المرأة")}
          </span>
        )}
      </span>
    </Link>
  );
}

export function BrandFooter() {
  const { t } = usePreferences();
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-sm text-muted-foreground">
        <Link
          to="/"
          className="nav-grow font-bold text-foreground"
          aria-label={`${t("زهراء")} — ${t("الرئيسية")}`}
        >
          {t("زهراء")} <span className="font-medium text-primary">| ZAHRAA</span>
        </Link>
        <span>{t("رعاية متكاملة لصحة المرأة")}</span>
      </div>
    </footer>
  );
}
