import type { Role } from "@/lib/format";

export type DemoLoginRole = Extract<Role, "hospital" | "provider" | "driver" | "patient" | "referral">;
export type DemoDashboardRole = DemoLoginRole | "super_admin";

export interface DemoLogin {
  role: DemoLoginRole;
  label: string;
  username: string;
  password: string;
  fullName: string;
}

export const DEMO_LOGINS: DemoLogin[] = [
  {
    role: "hospital",
    label: "Hospital Partner",
    username: "hospital.demo@mediconnect.local",
    password: "DemoAccess123!",
    fullName: "Demo Hospital Partner",
  },
  {
    role: "provider",
    label: "Ambulance Owner",
    username: "provider.demo@mediconnect.local",
    password: "DemoAccess123!",
    fullName: "Demo Ambulance Owner",
  },
  {
    role: "driver",
    label: "Driver",
    username: "driver.demo@mediconnect.local",
    password: "DemoAccess123!",
    fullName: "Demo Driver",
  },
  {
    role: "patient",
    label: "Patient",
    username: "patient.demo@mediconnect.local",
    password: "DemoAccess123!",
    fullName: "Demo Patient",
  },
  {
    role: "referral",
    label: "Referral Partner",
    username: "referral.demo@mediconnect.local",
    password: "DemoAccess123!",
    fullName: "Demo Referral Partner",
  },
];

export const DEMO_DASHBOARD_OPTIONS: Array<{ role: DemoDashboardRole; label: string }> = [
  { role: "super_admin", label: "Super Admin" },
  ...DEMO_LOGINS.map(({ role, label }) => ({ role, label })),
];

export interface RegisteredDemoUser {
  id: string;
  role: DemoLoginRole;
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}

const DEMO_USERS_KEY = "mediconnect-demo-users-v1";

export function getRegisteredDemoUsers(): RegisteredDemoUser[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DEMO_USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as RegisteredDemoUser[]) : [];
  } catch {
    return [];
  }
}

export function registerDemoUser(input: Omit<RegisteredDemoUser, "id">): RegisteredDemoUser {
  const existing = getRegisteredDemoUsers();
  const normalizedEmail = input.email.trim().toLowerCase();
  const duplicate = existing.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (duplicate) {
    throw new Error("An account with this email already exists in demo mode.");
  }
  const user: RegisteredDemoUser = {
    ...input,
    id: `demo-user-${Date.now()}`,
    email: normalizedEmail,
  };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(DEMO_USERS_KEY, JSON.stringify([...existing, user]));
  }
  return user;
}

export function updateDemoUserPassword(email: string, password: string): boolean {
  if (typeof window === "undefined") return false;
  const normalizedEmail = email.trim().toLowerCase();
  const users = getRegisteredDemoUsers();
  const idx = users.findIndex((u) => u.email.toLowerCase() === normalizedEmail);
  if (idx === -1) return false;
  const next = users.map((u, i) => (i === idx ? { ...u, password } : u));
  window.localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(next));
  return true;
}

export function getDemoLogin(role: DemoLoginRole) {
  return DEMO_LOGINS.find((login) => login.role === role);
}

export function authenticateDemoLogin(username: string, password: string) {
  const normalizedUsername = username.trim().toLowerCase();
  if (
    (normalizedUsername === "admin" || normalizedUsername === "admin@mediconnect.local") &&
    password === "MediConnect@2026"
  ) {
    return {
      role: "super_admin" as const,
      label: "Super Admin",
      username: "admin@mediconnect.local",
      password,
      fullName: "Super Admin",
    };
  }
  const builtIn = DEMO_LOGINS.find(
    (login) => login.username === normalizedUsername && login.password === password,
  );
  if (builtIn) return builtIn;
  const registered = getRegisteredDemoUsers().find(
    (user) => user.email === normalizedUsername && user.password === password,
  );
  if (registered) {
    return {
      role: registered.role,
      label: registered.fullName,
      username: registered.email,
      password: registered.password,
      fullName: registered.fullName,
      userId: registered.id,
    };
  }
  return undefined;
}
