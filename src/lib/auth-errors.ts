/**
 * Map Supabase auth errors to Arabic dictionary keys for t().
 *
 * Accepts the whole error object (AuthError has message/status/name/code)
 * or a bare message string. Network failures and server 5xx get their own
 * messages so an outage no longer looks like wrong credentials.
 */

type AuthErrorLike = {
  message?: string | undefined;
  status?: number | undefined;
  name?: string | undefined;
  code?: string | undefined;
};

export function authErrorKey(
  error: string | AuthErrorLike | null | undefined,
  fallback: string,
): string {
  const message = typeof error === "string" ? error : (error?.message ?? "");
  const status = typeof error === "string" ? undefined : error?.status;
  const name = typeof error === "string" ? "" : (error?.name ?? "");
  const m = message.toLowerCase();

  if (m.includes("invalid login credentials")) return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  if (m.includes("email not confirmed")) return "يرجى تأكيد بريدك الإلكتروني أولاً.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "هذا البريد مسجل بالفعل. جرّب تسجيل الدخول.";
  if (
    m.includes("password") &&
    (m.includes("weak") || m.includes("at least") || m.includes("short") || m.includes("same"))
  )
    return "كلمة المرور ضعيفة. استخدم كلمة مرور أطول.";
  if (status === 429 || m.includes("rate limit") || m.includes("too many"))
    return "محاولات كثيرة. انتظر قليلاً ثم حاول مرة أخرى.";
  if (m.includes("database error") || m.includes("saving new user"))
    return "حدث خطأ في قاعدة البيانات أثناء إنشاء الحساب. حاول مرة أخرى لاحقاً.";
  if (m.includes("sending") && m.includes("email"))
    return "تعذر إرسال بريد التأكيد. حاول مرة أخرى لاحقاً.";
  if (m.includes("signups not allowed") || m.includes("signup is disabled"))
    return "إنشاء الحسابات غير متاح حالياً.";
  if (m.includes("invalid email") || m.includes("unable to validate email"))
    return "البريد الإلكتروني غير صالح.";

  // Network / offline: Supabase wraps fetch failures in
  // AuthRetryableFetchError (status 0), and browsers throw TypeErrors
  // like "Failed to fetch" / "Load failed" before that.
  if (
    status === 0 ||
    name === "AuthRetryableFetchError" ||
    m.includes("failed to fetch") ||
    m.includes("load failed") ||
    m.includes("network") ||
    m.includes("offline") ||
    m.includes("timeout") ||
    m.includes("timed out") ||
    m.includes("aborted")
  )
    return "تعذر الاتصال بالخادم. تحقق من اتصالك بالإنترنت وحاول مرة أخرى.";

  if (
    (status !== undefined && status >= 500) ||
    m.includes("internal server error") ||
    m.includes("service unavailable") ||
    m.includes("bad gateway") ||
    m.includes("gateway timeout")
  )
    return "حدث خطأ في الخادم. حاول مرة أخرى بعد قليل.";

  return fallback;
}
