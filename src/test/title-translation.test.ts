import { describe, expect, it } from "vitest";
import { translateTitle } from "@/components/Preferences";

describe("translateTitle", () => {
  it("translates the home title to English and back", () => {
    const ar = "قسم النساء والتوليد — نظام الإدارة";
    const en = "Obstetrics & Gynecology — Management System";
    expect(translateTitle(ar, "en")).toBe(en);
    expect(translateTitle(en, "ar")).toBe(ar);
    expect(translateTitle(ar, "ar")).toBe(ar);
  });

  it("translates library and article titles segment by segment", () => {
    expect(translateTitle("المكتبة التوعوية — قسم النساء والتوليد", "en")).toBe(
      "Awareness library — Obstetrics & Gynecology",
    );
    expect(
      translateTitle("مقال تجريبي: متابعة الحمل — يُستبدل بمقال مُراجَع — المكتبة التوعوية", "en"),
    ).toBe("Sample: Pregnancy follow-up — replace with reviewed article — Awareness library");
  });

  it("leaves unknown segments untouched", () => {
    expect(translateTitle("عنوان جديد — قسم النساء والتوليد", "en")).toBe(
      "عنوان جديد — Obstetrics & Gynecology",
    );
  });
});
