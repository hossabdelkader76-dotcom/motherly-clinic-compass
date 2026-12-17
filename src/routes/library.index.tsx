import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PublicShell } from "@/components/PublicShell";
import { ArticleCard, LibraryDisclaimer } from "@/components/ArticleCard";
import { usePreferences } from "@/components/Preferences";
import { articleCategories, articles, type ArticleCategory } from "@/data/articles";

export const Route = createFileRoute("/library/")({
  head: () => ({
    meta: [
      { title: "المكتبة التوعوية — قسم النساء والتوليد" },
      {
        name: "description",
        content: "مقالات توعوية قصيرة في الحمل والولادة وصحة المرأة والفحوصات.",
      },
      { property: "og:title", content: "المكتبة التوعوية — قسم النساء والتوليد" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LibraryPage,
});

function LibraryPage() {
  const { language, t } = usePreferences();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ArticleCategory | "all">("all");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      if (category !== "all" && a.category !== category) return false;
      if (!q) return true;
      const haystack = [a.title.ar, a.title.en, a.summary.ar, a.summary.en].join(" ").toLowerCase();
      return haystack.includes(q);
    });
  }, [query, category]);

  const chipClass = (active: boolean) =>
    `whitespace-nowrap rounded-full px-4 py-1.5 text-sm ${
      active
        ? "bg-primary text-primary-foreground"
        : "border bg-card text-muted-foreground hover:bg-accent"
    }`;

  return (
    <PublicShell
      title="المكتبة التوعوية"
      subtitle="مقالات قصيرة في الحمل والولادة وصحة المرأة والفحوصات والمتابعة"
    >
      <LibraryDisclaimer />

      <div className="flex flex-col gap-3">
        <label className="sr-only" htmlFor="library-search">
          {t("ابحثي في المقالات")}
        </label>
        <input
          id="library-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("ابحثي في المقالات")}
          className="w-full rounded-lg border bg-card px-3 py-2.5 sm:max-w-md"
        />
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={t("التصنيفات")}>
          <button
            type="button"
            className={chipClass(category === "all")}
            onClick={() => setCategory("all")}
          >
            {t("الكل")}
          </button>
          {articleCategories.map((c) => (
            <button
              key={c.value}
              type="button"
              className={chipClass(category === c.value)}
              onClick={() => setCategory(c.value)}
            >
              {c.label[language]}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="text-muted-foreground">{t("لا توجد مقالات مطابقة لبحثك.")}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((a) => (
            <ArticleCard key={a.slug} article={a} />
          ))}
        </div>
      )}
    </PublicShell>
  );
}
