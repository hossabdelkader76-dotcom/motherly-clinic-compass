import { usePreferences } from "@/components/Preferences";

/** Bilingual loading placeholder for DB-backed pages. */
export function DataLoading() {
  const { t } = usePreferences();
  return (
    <p role="status" className="rounded-2xl border bg-card p-5 text-muted-foreground shadow-soft">
      {t("جاري تحميل البيانات...")}
    </p>
  );
}

/** Bilingual error state with retry; raw DB errors stay in the console. */
export function DataError({ onRetry }: { onRetry: () => void }) {
  const { t } = usePreferences();
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/40 bg-destructive/5 p-5 shadow-soft"
    >
      <p className="text-sm font-medium">{t("تعذر تحميل البيانات. حاول مرة أخرى.")}</p>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
      >
        {t("حاول مرة أخرى")}
      </button>
    </div>
  );
}

/** Bilingual empty state (Arabic key in, English from the dictionary). */
export function DataEmpty({ message }: { message: string }) {
  const { t } = usePreferences();
  return <p className="text-sm text-muted-foreground">{t(message)}</p>;
}
