import { describe, expect, it } from "vitest";
import { translateTitle } from "@/components/Preferences";

describe("translateTitle", () => {
  it("translates the home title to English and back", () => {
    const ar = "زهراء — رعاية متكاملة لصحة المرأة";
    const en = "ZAHRAA — Women's Health & Gynecology";
    expect(translateTitle(ar, "en")).toBe(en);
    expect(translateTitle(en, "ar")).toBe(ar);
    expect(translateTitle(ar, "ar")).toBe(ar);
  });

  it("translates library and article titles segment by segment", () => {
    expect(translateTitle("المكتبة التوعوية — زهراء", "en")).toBe("Awareness library — ZAHRAA");
    expect(
      translateTitle("مقال تجريبي: متابعة الحمل — يُستبدل بمقال مُراجَع — المكتبة التوعوية", "en"),
    ).toBe("Sample: Pregnancy follow-up — replace with reviewed article — Awareness library");
  });

  it("leaves unknown segments untouched", () => {
    expect(translateTitle("عنوان جديد — زهراء", "en")).toBe("عنوان جديد — ZAHRAA");
  });
});
