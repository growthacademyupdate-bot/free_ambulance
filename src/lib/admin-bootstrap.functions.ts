import { createServerFn } from "@tanstack/react-start";

/** Returns the demo Super Admin sign-in details. */
export const getDefaultAdminLogin = createServerFn({ method: "POST" }).handler(async () => {
  const { ensureDefaultAdminAccount } = await import("./admin-bootstrap.server");
  const login = await ensureDefaultAdminAccount();
  return { ...login, status: "active" as const };
});
