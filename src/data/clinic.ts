/**
 * Shared formatting helper plus the logged-out home-page fallback counts.
 *
 * Role pages read live rows from Supabase (src/lib/clinic-data.ts). The
 * static arrays below only seed the public home stats, because RLS allows
 * doctors/services reads to authenticated users only; signed-in visitors
 * get live counts instead. Keep the lengths in sync with the DB seed.
 */
export const services = [
  { name: "كشف عادي", price: 400 },
  { name: "كشف استشاري", price: 700 },
  { name: "سونار 2D", price: 350 },
  { name: "سونار 4D", price: 900 },
  { name: "ولادة طبيعية", price: 8000 },
  { name: "ولادة قيصرية", price: 15000 },
  { name: "منظار رحمي", price: 12000 },
  { name: "تحاليل متابعة حمل", price: 600 },
  { name: "إقامة يوم بالقسم", price: 1500 },
  { name: "حضانة يوم", price: 2500 },
];

export const doctors = [
  { id: "d1", name: "د. منى عبد الرحمن" },
  { id: "d2", name: "د. أحمد السيد" },
  { id: "d3", name: "د. سارة فؤاد" },
];

export const egp = (n: number, language: "ar" | "en" = "ar") =>
  `${n.toLocaleString(language === "en" ? "en-US" : "ar-EG")} ${language === "en" ? "EGP" : "ج.م"}`;
