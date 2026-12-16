/**
 * Patient-awareness library articles.
 *
 * PLACEHOLDER DATA SOURCE: these are clearly-marked SAMPLE articles showing
 * the layout only. They contain no medical advice and must be replaced with
 * reviewed content (with a real journal / medical-body source and a named
 * reviewing doctor) before launch. The intended home for real articles is
 * the `articles` table proposed in docs/ARTICLES_TABLE_PROPOSAL.sql; when
 * that lands, swap this module for Supabase queries keeping the same shape.
 */

export type ArticleCategory = "pregnancy-birth" | "womens-health" | "checkups" | "awareness";

export const articleCategories: {
  value: ArticleCategory;
  label: { ar: string; en: string };
}[] = [
  { value: "pregnancy-birth", label: { ar: "الحمل والولادة", en: "Pregnancy & birth" } },
  { value: "womens-health", label: { ar: "صحة المرأة", en: "Women's health" } },
  { value: "checkups", label: { ar: "الفحوصات والمتابعة", en: "Checkups & follow-up" } },
  { value: "awareness", label: { ar: "التوعية", en: "Awareness" } },
];

export type Article = {
  slug: string;
  category: ArticleCategory;
  title: { ar: string; en: string };
  summary: { ar: string; en: string };
  /** Body paragraphs per language. */
  body: { ar: string[]; en: string[] };
  imageUrl: string | null;
  /** Journal / medical body the article is based on. */
  source: { ar: string; en: string };
  /** Reviewing doctor's name, when available. */
  reviewer: string | null;
  publishedAt: string | null;
  status: "sample" | "published";
  /** Patient statuses this article is relevant to (patient-page surfacing). */
  conditionTags: string[];
};

const sampleBody = {
  ar: [
    "هذا مقال تجريبي لعرض شكل صفحة المكتبة فقط، ولا يحتوي على أي معلومات طبية. يُستبدل قبل الإطلاق بمقال قصير مُراجَع من طبيب بالقسم.",
    "المقال الحقيقي يجب أن يذكر مصدره (مجلة علمية أو جهة طبية معروفة)، واسم الطبيب المُراجِع إن أمكن، وتاريخ النشر، وأن يُكتب بلغة بسيطة للمريضة.",
  ],
  en: [
    "This is a sample article showing the library layout only. It contains no medical information and must be replaced before launch with a short article reviewed by a doctor in the department.",
    "A real article should name its source (a journal or known medical body), the reviewing doctor if possible, and its publish date, and be written in plain language for patients.",
  ],
};

const sampleSource = {
  ar: "قيد التحديد — أضف مصدراً من مجلة علمية أو جهة طبية معروفة",
  en: "TBD — add journal/medical body source",
};

export const articles: Article[] = [
  {
    slug: "sample-pregnancy-follow-up",
    category: "pregnancy-birth",
    title: {
      ar: "مقال تجريبي: متابعة الحمل — يُستبدل بمقال مُراجَع",
      en: "Sample: Pregnancy follow-up — replace with reviewed article",
    },
    summary: {
      ar: "نبذة تجريبية قصيرة تظهر في بطاقة المقال. تُستبدل بملخص المقال المُراجَع.",
      en: "Short sample summary shown on the article card. Replace with the reviewed article's summary.",
    },
    body: sampleBody,
    imageUrl: null,
    source: sampleSource,
    reviewer: null,
    publishedAt: null,
    status: "sample",
    conditionTags: ["متابعة حمل", "ولادة"],
  },
  {
    slug: "sample-womens-health",
    category: "womens-health",
    title: {
      ar: "مقال تجريبي: صحة المرأة — يُستبدل بمقال مُراجَع",
      en: "Sample: Women's health — replace with reviewed article",
    },
    summary: {
      ar: "نبذة تجريبية قصيرة تظهر في بطاقة المقال. تُستبدل بملخص المقال المُراجَع.",
      en: "Short sample summary shown on the article card. Replace with the reviewed article's summary.",
    },
    body: sampleBody,
    imageUrl: null,
    source: sampleSource,
    reviewer: null,
    publishedAt: null,
    status: "sample",
    conditionTags: ["أمراض نساء"],
  },
  {
    slug: "sample-checkups-follow-up",
    category: "checkups",
    title: {
      ar: "مقال تجريبي: الفحوصات والمتابعة — يُستبدل بمقال مُراجَع",
      en: "Sample: Checkups & follow-up — replace with reviewed article",
    },
    summary: {
      ar: "نبذة تجريبية قصيرة تظهر في بطاقة المقال. تُستبدل بملخص المقال المُراجَع.",
      en: "Short sample summary shown on the article card. Replace with the reviewed article's summary.",
    },
    body: sampleBody,
    imageUrl: null,
    source: sampleSource,
    reviewer: null,
    publishedAt: null,
    status: "sample",
    conditionTags: ["متابعة حمل", "بعد الولادة"],
  },
  {
    slug: "sample-cervical-cancer-awareness",
    category: "awareness",
    title: {
      ar: "مقال تجريبي: التوعية بسرطان عنق الرحم — يُستبدل بمقال مُراجَع",
      en: "Sample: Cervical cancer awareness — replace with reviewed article",
    },
    summary: {
      ar: "نبذة تجريبية قصيرة تظهر في بطاقة المقال. تُستبدل بملخص المقال المُراجَع.",
      en: "Short sample summary shown on the article card. Replace with the reviewed article's summary.",
    },
    body: sampleBody,
    imageUrl: null,
    source: sampleSource,
    reviewer: null,
    publishedAt: null,
    status: "sample",
    conditionTags: ["أمراض نساء"],
  },
];

export function categoryLabel(category: ArticleCategory, language: "ar" | "en"): string {
  return articleCategories.find((c) => c.value === category)?.label[language] ?? category;
}

export function articleBySlug(slug: string): Article | undefined {
  return articles.find((a) => a.slug === slug);
}

export function relatedArticles(article: Article, limit = 3): Article[] {
  const sameCategory = articles.filter(
    (a) => a.slug !== article.slug && a.category === article.category,
  );
  const rest = articles.filter((a) => a.slug !== article.slug && a.category !== article.category);
  return [...sameCategory, ...rest].slice(0, limit);
}

/** First article relevant to a patient's condition/status, if any. */
export function articleForCondition(status: string): Article | undefined {
  return articles.find((a) => a.conditionTags.includes(status));
}
