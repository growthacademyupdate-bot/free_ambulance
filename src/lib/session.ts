import {
  DEMO_LOGINS,
  getRegisteredDemoUsers,
  type DemoDashboardRole,
} from "@/lib/demo-logins";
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
  const stored = window.localStorage.getItem(DEMO_SESSION_KEY);
  if (!stored) return null;

  if (stored === "super_admin") {
    return {
      userId: "demo-super_admin",
      email: "admin@mediconnect.local",
      fullName: "Super Admin",
      roles: ["super_admin"],
      isDemo: true,
    };
  }

  const login = DEMO_LOGINS.find((item) => item.role === stored);
  if (login) {
    return {
      userId: `demo-${login.role}`,
      email: login.username,
      fullName: login.fullName,
      roles: [login.role],
      isDemo: true,
    };
  }

  const registered = getRegisteredDemoUsers().find((u) => u.id === stored || u.email === stored);
  if (registered) {
    return {
      userId: registered.id,
      email: registered.email,
      fullName: registered.fullName,
      roles: [registered.role],
      isDemo: true,
    };
  }

  return null;
}

export function saveDemoSession(roleOrUserId: DemoDashboardRole | string) {
  window.localStorage.setItem(DEMO_SESSION_KEY, roleOrUserId);
}

export function clearDemoSession() {
  window.localStorage.removeItem(DEMO_SESSION_KEY);
}

export async function fetchSession(): Promise<SessionInfo | null> {
  return getLocalDemoSession();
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
