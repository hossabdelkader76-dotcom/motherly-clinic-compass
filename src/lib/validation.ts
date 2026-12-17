/**
 * Client-side form validation. Each helper returns an Arabic dictionary
 * key for t() (see Preferences.tsx), or null when the value is valid.
 * Inline messages replace the browser's native bubbles, which always
 * render in the browser language inside our Arabic-first UI.
 */

export const PASSWORD_MIN_LENGTH = 6;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRequired(value: string): string | null {
  return value.trim() ? null : "هذا الحقل مطلوب.";
}

export function validateEmail(value: string): string | null {
  const email = value.trim();
  if (!email) return "يرجى إدخال البريد الإلكتروني.";
  if (!EMAIL_PATTERN.test(email)) return "البريد الإلكتروني غير صالح.";
  return null;
}

export function validatePassword(
  value: string,
  { minLength = 0 }: { minLength?: number } = {},
): string | null {
  if (!value) return "يرجى إدخال كلمة المرور.";
  if (value.length < minLength) return "كلمة المرور قصيرة. استخدم 6 أحرف على الأقل.";
  return null;
}

export function validatePasswordConfirmation(
  password: string,
  confirmation: string,
): string | null {
  if (!confirmation) return "يرجى تأكيد كلمة المرور.";
  if (confirmation !== password) return "كلمتا المرور غير متطابقتين.";
  return null;
}

/** Optional field: empty is fine, but a provided value must look like a phone number. */
export function validatePhone(value: string): string | null {
  const phone = value.trim();
  if (!phone) return null;
  const digits = phone.replace(/[\s()-]/g, "");
  if (!/^\+?\d{7,15}$/.test(digits)) return "رقم الهاتف غير صالح.";
  return null;
}
