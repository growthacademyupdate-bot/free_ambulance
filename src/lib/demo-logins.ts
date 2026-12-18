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

export function getDemoLogin(role: DemoLoginRole) {
  return DEMO_LOGINS.find((login) => login.role === role);
}

export function authenticateDemoLogin(username: string, password: string) {
  const normalizedUsername = username.trim().toLowerCase();
  return DEMO_LOGINS.find(
    (login) => login.username === normalizedUsername && login.password === password,
  );
}
