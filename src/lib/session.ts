import { supabase } from "@/integrations/supabase/client";
import { DEMO_LOGINS, type DemoLoginRole } from "@/lib/demo-logins";
import type { Role } from "@/lib/format";

export interface SessionInfo {
  userId: string;
  email: string;
  fullName: string;
  roles: Role[];
  isDemo?: boolean;
}

export const SESSION_KEY = ["session"] as const;
export const ADMIN_EMAIL_DOMAIN = "mediconnect.local";
export const DEMO_SESSION_KEY = "mediconnect-demo-session-v1";

function getLocalDemoSession(): SessionInfo | null {
  if (typeof window === "undefined") return null;
  const role = window.localStorage.getItem(DEMO_SESSION_KEY);
  if (!role) return null;
  const login = DEMO_LOGINS.find((item) => item.role === role);
  if (!login) return null;
  return {
    userId: `demo-${login.role}`,
    email: login.username,
    fullName: login.fullName,
    roles: [login.role],
    isDemo: true,
  };
}

export function saveDemoSession(role: DemoLoginRole) {
  window.localStorage.setItem(DEMO_SESSION_KEY, role);
}

export function clearDemoSession() {
  window.localStorage.removeItem(DEMO_SESSION_KEY);
}

export async function fetchSession(): Promise<SessionInfo | null> {
  const demoSession = getLocalDemoSession();
  if (demoSession) return demoSession;
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;
  const [roles, profile] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
  ]);
  return {
    userId: user.id,
    email: user.email ?? "",
    fullName: profile.data?.full_name || user.email || "Account",
    roles: (roles.data ?? []).map((r) => r.role),
  };
}

export const sessionQuery = {
  queryKey: SESSION_KEY,
  queryFn: fetchSession,
  staleTime: 60_000,
};

const ORDER: Role[] = ["super_admin", "hospital", "provider", "driver", "referral", "patient"];
export function primaryRole(roles: Role[]): Role | null {
  return ORDER.find((r) => roles.includes(r)) ?? null;
}

export function homeFor(roles: Role[]) {
  switch (primaryRole(roles)) {
    case "super_admin":
      return "/admin" as const;
    case "hospital":
      return "/hospital" as const;
    case "provider":
      return "/provider" as const;
    case "driver":
      return "/driver" as const;
    case "referral":
      return "/referral" as const;
    case "patient":
      return "/patient" as const;
    default:
      return "/" as const;
  }
}

/** Sign-in accepts an email, or a plain username for accounts without a mailbox. */
export function loginToEmail(login: string) {
  const v = login.trim().toLowerCase();
  return v.includes("@") ? v : `${v}@${ADMIN_EMAIL_DOMAIN}`;
}
