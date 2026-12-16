import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { redirect } from "@tanstack/react-router";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type AppRole = "admin" | "doctor" | "nurse" | "patient";

export const roleHome: Record<AppRole, "/admin" | "/doctor" | "/nurse" | "/patient"> = {
  admin: "/admin",
  doctor: "/doctor",
  nurse: "/nurse",
  patient: "/patient",
};

const rolePriority: AppRole[] = ["admin", "doctor", "nurse", "patient"];

/** Highest-priority role for the user, or null if they have no role row. */
export async function fetchRole(userId: string): Promise<AppRole | null> {
  const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  if (error || !data || data.length === 0) return null;
  const roles = new Set(data.map((row) => row.role));
  return rolePriority.find((role) => roles.has(role)) ?? null;
}

/**
 * TanStack Router beforeLoad guard for the role pages.
 *
 * The Supabase session lives in browser storage, so on the server there is
 * nothing to check: SSR renders the Shell's "checking session" state and the
 * client-side gate in Shell redirects after hydration. Client-side
 * navigations are guarded here before the page loads. Admin may view all
 * pages; anyone else is sent to their own role page.
 */
export async function requireRole(allowed: AppRole) {
  if (typeof window === "undefined") return { role: null as AppRole | null };
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw redirect({ to: "/" });
  const role = await fetchRole(session.user.id);
  if (!role) throw redirect({ to: "/" });
  if (role !== "admin" && role !== allowed) throw redirect({ to: roleHome[role] });
  return { role };
}

/** Map common Supabase auth errors to Arabic dictionary keys for t(). */
export function authErrorKey(message: string, fallback: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  if (m.includes("email not confirmed")) return "يرجى تأكيد بريدك الإلكتروني أولاً.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "هذا البريد مسجل بالفعل. جرّب تسجيل الدخول.";
  if (
    m.includes("password") &&
    (m.includes("weak") || m.includes("at least") || m.includes("short"))
  )
    return "كلمة المرور ضعيفة. استخدم كلمة مرور أطول.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "محاولات كثيرة. انتظر قليلاً ثم حاول مرة أخرى.";
  if (m.includes("database error") || m.includes("saving new user"))
    return "حدث خطأ في قاعدة البيانات أثناء إنشاء الحساب. حاول مرة أخرى لاحقاً.";
  if (m.includes("sending") && m.includes("email"))
    return "تعذر إرسال بريد التأكيد. حاول مرة أخرى لاحقاً.";
  if (m.includes("signups not allowed") || m.includes("signup is disabled"))
    return "إنشاء الحسابات غير متاح حالياً.";
  if (m.includes("invalid email") || m.includes("unable to validate email"))
    return "البريد الإلكتروني غير صالح.";
  return fallback;
}

type AuthContextValue = {
  session: Session | null;
  role: AppRole | null;
  loading: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function applySession(next: Session | null) {
      if (cancelled) return;
      setSession(next);
      if (!next) {
        setRole(null);
        setLoading(false);
        return;
      }
      const nextRole = await fetchRole(next.user.id).catch(() => null);
      if (cancelled) return;
      setRole(nextRole);
      setLoading(false);
    }

    supabase.auth
      .getSession()
      .then(({ data }) => applySession(data.session))
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      // Defer: awaiting Supabase calls inside this callback can deadlock
      // on the auth client's internal lock.
      setTimeout(() => void applySession(nextSession), 0);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const value: AuthContextValue = {
    session,
    role,
    loading,
    signOut: async () => {
      await supabase.auth.signOut();
      setSession(null);
      setRole(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
