import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Shell, Panel } from "@/components/Shell";
import { usePreferences } from "@/components/Preferences";
import { requireRole } from "@/lib/auth";
import {
  articleCategories,
  articles as seedArticles,
  categoryLabel,
  type Article,
  type ArticleCategory,
} from "@/data/articles";

/**
 * Article management for admin/doctor.
 *
 * LOCAL-ONLY for now: edits live in component state and are NOT saved.
 * Once the articles table (docs/ARTICLES_TABLE_PROPOSAL.sql) is applied via
 * Lovable, wire this form to Supabase insert/update and the list to a query.
 */
export const Route = createFileRoute("/library-admin")({
  beforeLoad: () => requireRole("doctor"),
  head: () => ({
    meta: [
      { title: "إدارة مقالات المكتبة — قسم النساء والتوليد" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LibraryAdminPage,
});

const inputClass = "w-full rounded-lg border bg-background px-3 py-2.5 font-normal";

function LibraryAdminPage() {
  const { language, t } = usePreferences();
  const [items, setItems] = useState<Article[]>(seedArticles);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const get = (name: string) => String(data.get(name) ?? "").trim();
    const titleAr = get("titleAr");
    const slug =
      editingSlug ??
      (get("slug") ||
        titleAr
          .toLowerCase()
          .replace(/[^\p{L}\p{N}]+/gu, "-")
          .replace(/^-|-$/g, "") ||
        `article-${Date.now()}`);

    const article: Article = {
      slug,
      category: get("category") as ArticleCategory,
      title: { ar: titleAr, en: get("titleEn") || titleAr },
      summary: { ar: get("summaryAr"), en: get("summaryEn") || get("summaryAr") },
      body: {
        ar: get("bodyAr")
          .split(/\n{2,}/)
          .filter(Boolean),
        en: (get("bodyEn") || get("bodyAr")).split(/\n{2,}/).filter(Boolean),
      },
      imageUrl: get("imageUrl") || null,
      source: {
        ar: get("source") || "قيد التحديد — أضف مصدراً من مجلة علمية أو جهة طبية معروفة",
        en: get("source") || "TBD — add journal/medical body source",
      },
      reviewer: get("reviewer") || null,
      publishedAt: get("publishedAt") || null,
      status: get("status") === "published" ? "published" : "sample",
      conditionTags: get("conditionTags")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    };

    setItems((prev) =>
      editingSlug ? prev.map((a) => (a.slug === editingSlug ? article : a)) : [...prev, article],
    );
    setEditingSlug(null);
    form.reset();
  }

  const editing = items.find((a) => a.slug === editingSlug);

  return (
    <Shell
      title="إدارة مقالات المكتبة"
      subtitle="إضافة وتعديل مقالات المكتبة التوعوية"
      requiredRole="doctor"
    >
      <p role="note" className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">
        {t(
          "هذه اللوحة محلية حالياً: التعديلات لا تُحفظ بعد، وستُربط بجدول المقالات في قاعدة البيانات.",
        )}
      </p>

      <Panel title={editing ? "تعديل مقال" : "إضافة مقال"}>
        <form
          key={editingSlug ?? "new"}
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={handleSubmit}
        >
          <Field label={t("العنوان بالعربية")}>
            <input
              name="titleAr"
              required
              defaultValue={editing?.title.ar}
              className={inputClass}
            />
          </Field>
          <Field label={t("العنوان بالإنجليزية")}>
            <input name="titleEn" defaultValue={editing?.title.en} className={inputClass} />
          </Field>
          <Field label={t("التصنيف")}>
            <select
              name="category"
              defaultValue={editing?.category ?? "pregnancy-birth"}
              className={inputClass}
            >
              {articleCategories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label[language]}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("الحالة")}>
            <select name="status" defaultValue={editing?.status ?? "sample"} className={inputClass}>
              <option value="sample">{t("تجريبي / مسودة")}</option>
              <option value="published">{t("منشور")}</option>
            </select>
          </Field>
          <Field label={t("ملخص بالعربية")}>
            <textarea
              name="summaryAr"
              required
              rows={2}
              defaultValue={editing?.summary.ar}
              className={inputClass}
            />
          </Field>
          <Field label={t("ملخص بالإنجليزية")}>
            <textarea
              name="summaryEn"
              rows={2}
              defaultValue={editing?.summary.en}
              className={inputClass}
            />
          </Field>
          <Field label={t("النص بالعربية")}>
            <textarea
              name="bodyAr"
              required
              rows={6}
              defaultValue={editing?.body.ar.join("\n\n")}
              className={inputClass}
            />
          </Field>
          <Field label={t("النص بالإنجليزية")}>
            <textarea
              name="bodyEn"
              rows={6}
              defaultValue={editing?.body.en.join("\n\n")}
              className={inputClass}
            />
          </Field>
          <Field label={t("المصدر (مجلة علمية أو جهة طبية)")}>
            <input name="source" defaultValue={editing?.source.en} className={inputClass} />
          </Field>
          <Field label={t("الطبيب المُراجِع")}>
            <input name="reviewer" defaultValue={editing?.reviewer ?? ""} className={inputClass} />
          </Field>
          <Field label={t("رابط الصورة")}>
            <input
              name="imageUrl"
              type="url"
              defaultValue={editing?.imageUrl ?? ""}
              className={inputClass}
            />
          </Field>
          <Field label={t("تاريخ النشر")}>
            <input
              name="publishedAt"
              type="date"
              defaultValue={editing?.publishedAt ?? ""}
              className={inputClass}
            />
          </Field>
          <Field label={t("وسوم الحالة (مفصولة بفواصل)")}>
            <input
              name="conditionTags"
              defaultValue={editing?.conditionTags.join(", ")}
              className={inputClass}
            />
          </Field>
          {!editing && (
            <Field label="slug">
              <input name="slug" dir="ltr" className={inputClass} />
            </Field>
          )}
          <div className="flex gap-3 sm:col-span-2">
            <button
              type="submit"
              className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              {editing ? t("حفظ التعديل") : t("إضافة المقال")}
            </button>
            {editing && (
              <button
                type="button"
                onClick={() => setEditingSlug(null)}
                className="rounded-lg border px-5 py-2.5 text-sm font-semibold hover:bg-accent"
              >
                {t("إلغاء")}
              </button>
            )}
          </div>
        </form>
      </Panel>

      <Panel title="المقالات الحالية">
        <ul className="space-y-2">
          {items.map((a) => (
            <li
              key={a.slug}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted p-3 text-sm"
            >
              <span>
                <b>{a.title[language]}</b>{" "}
                <span className="text-muted-foreground">
                  — {categoryLabel(a.category, language)} ·{" "}
                  {a.status === "sample" ? t("تجريبي / مسودة") : t("منشور")}
                </span>
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSlug(a.slug)}
                  className="rounded-lg border bg-background px-3 py-1.5 hover:bg-accent"
                >
                  {t("تعديل")}
                </button>
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((x) => x.slug !== a.slug))}
                  className="rounded-lg border bg-background px-3 py-1.5 text-destructive hover:bg-accent"
                >
                  {t("حذف")}
                </button>
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </Shell>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="space-y-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}
