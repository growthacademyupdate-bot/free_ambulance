// The first Super Admin signs in with this username and password in demo mode.
export const DEFAULT_ADMIN = {
  username: "admin",
  password: "MediConnect@2026",
  email: "admin@mediconnect.local",
} as const;

export async function ensureDefaultAdminAccount() {
  return {
    username: DEFAULT_ADMIN.username,
    password: DEFAULT_ADMIN.password,
  };
}
