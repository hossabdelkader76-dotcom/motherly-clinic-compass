import { Link } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import { usePreferences } from "@/components/Preferences";
import { categoryLabel, type Article } from "@/data/articles";

export function ArticleCard({ article }: { article: Article }) {
  const { language, t } = usePreferences();
  return (
    <Link
      to="/library/$slug"
      params={{ slug: article.slug }}
      className="group flex flex-col overflow-hidden rounded-2xl border bg-card shadow-soft transition hover:-translate-y-0.5 hover:border-primary"
    >
      {article.imageUrl ? (
        <img src={article.imageUrl} alt="" className="h-36 w-full object-cover" />
      ) : (
        <div className="grid h-36 w-full place-items-center bg-secondary text-secondary-foreground">
          <BookOpen className="size-10" aria-hidden />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-secondary px-2.5 py-0.5 text-secondary-foreground">
            {categoryLabel(article.category, language)}
          </span>
          {article.status === "sample" && (
            <span className="rounded-full bg-destructive/10 px-2.5 py-0.5 text-destructive">
              {t("مقال تجريبي")}
            </span>
          )}
        </div>
        <h3 className="font-semibold group-hover:text-primary">{article.title[language]}</h3>
        <p className="text-sm text-muted-foreground">{article.summary[language]}</p>
        <span className="mt-auto pt-2 text-sm font-medium text-primary">
          {t("اقرئي المقال")} {language === "ar" ? "←" : "→"}
        </span>
      </div>
    </Link>
  );
}

export function LibraryDisclaimer() {
  const { t } = usePreferences();
  return (
    <p role="note" className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">
      {t("محتوى توعوي فقط، وليس تشخيصاً أو بديلاً عن الكشف الطبي.")}
    </p>
  );
}
