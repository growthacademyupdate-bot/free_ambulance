import { createServerFn } from "@tanstack/react-start";

/** Creates the first Super Admin account when none exists, and returns its sign-in details while unchanged. */
export const getDefaultAdminLogin = createServerFn({ method: "POST" }).handler(async () => {
  const { DEFAULT_ADMIN, ensureDefaultAdminAccount } = await import("./admin-bootstrap.server");
  try {
    const login = await ensureDefaultAdminAccount();
    return login ? { ...login, status: "active" as const } : null;
  } catch (error) {
    console.error("[admin-bootstrap]", error);
    if (
      process.env["NODE_ENV"] !== "production" &&
      error instanceof Error &&
      error.message.includes("SUPABASE_SERVICE_ROLE_KEY")
    ) {
      return {
        username: DEFAULT_ADMIN.username,
        password: DEFAULT_ADMIN.password,
        status: "local-unverified" as const,
      };
    }
    throw error;
  }
});
