import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { PublicShell } from "@/components/PublicShell";
import { ArticleCard, LibraryDisclaimer } from "@/components/ArticleCard";
import { usePreferences } from "@/components/Preferences";
import { articleBySlug, categoryLabel, relatedArticles } from "@/data/articles";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/library/$slug")({
  loader: ({ params }) => {
    const article = articleBySlug(params.slug);
    if (!article) throw notFound();
    return { article };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? `${loaderData.article.title.ar} — المكتبة التوعوية`
          : "المكتبة التوعوية",
      },
      {
        name: "description",
        content: loaderData?.article.summary.ar ?? "مقالات توعوية في صحة المرأة.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ArticlePage,
});

function ArticlePage() {
  const { article } = Route.useLoaderData();
  const { language, t } = usePreferences();
  const { session, role } = useAuth();
  const related = relatedArticles(article);

  return (
    <PublicShell
      translate={false}
      title={article.title[language]}
      subtitle={article.summary[language]}
    >
      <Link
        to="/library"
        className="nav-grow inline-block rounded-full text-sm font-medium text-primary hover:underline"
      >
        {language === "ar" ? "→" : "←"} {t("عودة إلى المكتبة")}
      </Link>

      <article className="space-y-6">
        {article.imageUrl && (
          <img src={article.imageUrl} alt="" className="max-h-80 w-full rounded-2xl object-cover" />
        )}

        <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <Meta k={t("التصنيف")} v={categoryLabel(article.category, language)} />
          <Meta k={t("المصدر")} v={article.source[language]} />
          <Meta k={t("مراجعة الطبيب")} v={article.reviewer ?? t("قيد التحديد")} />
          <Meta
            k={t("تاريخ النشر")}
            v={
              article.publishedAt
                ? new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-GB", {
                    dateStyle: "medium",
                  }).format(new Date(article.publishedAt))
                : t("قيد التحديد")
            }
          />
        </dl>

        {article.status === "sample" && (
          <p role="note" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
            {t("هذا مقال تجريبي لعرض الشكل فقط، ويُستبدل بمقال مُراجَع قبل الإطلاق.")}
          </p>
        )}

        <div className="max-w-3xl space-y-4 leading-relaxed">
          {article.body[language].map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>

        <LibraryDisclaimer />

        {/* Booking flow does not exist yet: signed-in patients go to their
            page, everyone else to sign-in. Wire this to doctor selection
            when booking lands. */}
        <div className="rounded-2xl border bg-card p-5 shadow-soft">
          <h2 className="font-semibold">{t("هل تحتاجين إلى كشف أو متابعة؟")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("احجزي موعداً مع أحد أطباء القسم لمناقشة حالتك.")}
          </p>
          <Link
            to={session && role === "patient" ? "/patient" : "/"}
            className="btn-grow mt-4 inline-block rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            {t("احجزي موعداً")}
          </Link>
        </div>
      </article>

      {related.length > 0 && (
        <section>
          <h2 className="mb-4 text-lg font-semibold">{t("مقالات ذات صلة")}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((a) => (
              <ArticleCard key={a.slug} article={a} />
            ))}
          </div>
        </section>
      )}
    </PublicShell>
  );
}

function Meta({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-xl bg-muted p-3">
      <dt className="text-xs text-muted-foreground">{k}</dt>
      <dd className="mt-0.5 font-medium">{v}</dd>
    </div>
  );
}
