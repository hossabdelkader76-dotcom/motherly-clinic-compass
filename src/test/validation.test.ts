import { describe, expect, it } from "vitest";

import { authErrorKey } from "@/lib/auth-errors";
import {
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
  validatePhone,
  validateRequired,
} from "@/lib/validation";

describe("form validation", () => {
  it("requires non-empty fields", () => {
    expect(validateRequired("")).not.toBeNull();
    expect(validateRequired("  ")).not.toBeNull();
    expect(validateRequired("منى")).toBeNull();
  });

  it("validates email format", () => {
    expect(validateEmail("")).not.toBeNull();
    expect(validateEmail("not-an-email")).not.toBeNull();
    expect(validateEmail("a@b")).not.toBeNull();
    expect(validateEmail("patient@example.com")).toBeNull();
  });

  it("enforces the minimum password length when asked", () => {
    expect(validatePassword("")).not.toBeNull();
    expect(validatePassword("12345", { minLength: 6 })).not.toBeNull();
    expect(validatePassword("123456", { minLength: 6 })).toBeNull();
    // Sign-in does not re-check length for existing accounts.
    expect(validatePassword("123")).toBeNull();
  });

  it("checks password confirmation matches", () => {
    expect(validatePasswordConfirmation("secret1", "")).not.toBeNull();
    expect(validatePasswordConfirmation("secret1", "secret2")).not.toBeNull();
    expect(validatePasswordConfirmation("secret1", "secret1")).toBeNull();
  });

  it("accepts an empty phone but rejects non-phone text", () => {
    expect(validatePhone("")).toBeNull();
    expect(validatePhone("abc!!!")).not.toBeNull();
    expect(validatePhone("123")).not.toBeNull();
    expect(validatePhone("01098765432")).toBeNull();
    expect(validatePhone("+20 109 876 5432")).toBeNull();
    expect(validatePhone("(010) 9876-5432")).toBeNull();
  });
});

describe("authErrorKey", () => {
  const fallback = "تعذر تسجيل الدخول.";

  it("maps invalid credentials", () => {
    expect(authErrorKey({ message: "Invalid login credentials", status: 400 }, fallback)).toBe(
      "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
    );
  });

  it("distinguishes network failures from invalid credentials", () => {
    const network = "تعذر الاتصال بالخادم. تحقق من اتصالك بالإنترنت وحاول مرة أخرى.";
    expect(authErrorKey({ message: "Failed to fetch", status: 0 }, fallback)).toBe(network);
    expect(
      authErrorKey({ message: "fetch failed", name: "AuthRetryableFetchError" }, fallback),
    ).toBe(network);
    expect(authErrorKey(new TypeError("Load failed"), fallback)).toBe(network);
  });

  it("distinguishes server 5xx errors", () => {
    const server = "حدث خطأ في الخادم. حاول مرة أخرى بعد قليل.";
    expect(authErrorKey({ message: "Internal Server Error", status: 500 }, fallback)).toBe(server);
    expect(authErrorKey({ message: "Service Unavailable", status: 503 }, fallback)).toBe(server);
  });

  it("keeps the specific database-error message ahead of generic 5xx", () => {
    expect(
      authErrorKey({ message: "Database error saving new user", status: 500 }, fallback),
    ).toContain("قاعدة البيانات");
  });

  it("surfaces a disabled email provider instead of a generic failure", () => {
    const disabled = "تسجيل الدخول بالبريد الإلكتروني غير مفعّل حالياً. تواصل مع إدارة القسم.";
    expect(
      authErrorKey(
        { message: "Email signups are disabled", status: 400, code: "email_provider_disabled" },
        fallback,
      ),
    ).toBe(disabled);
    expect(
      authErrorKey(
        { message: "Email logins are disabled", status: 422, code: "email_provider_disabled" },
        fallback,
      ),
    ).toBe(disabled);
  });

  it("falls back for unknown errors and accepts bare strings", () => {
    expect(authErrorKey({ message: "Something odd" }, fallback)).toBe(fallback);
    expect(authErrorKey("Invalid login credentials", fallback)).toContain("غير صحيحة");
    expect(authErrorKey(null, fallback)).toBe(fallback);
  });
});
