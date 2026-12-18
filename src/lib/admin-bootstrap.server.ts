import { supabaseAdmin } from "@/integrations/supabase/client.server";

// The first Super Admin signs in with this username and password. The login page shows
// them until the Super Admin changes the password from "My account".
export const DEFAULT_ADMIN = {
  username: "admin",
  password: "MediConnect@2026",
  email: "admin@mediconnect.local",
} as const;

export async function ensureDefaultAdminAccount() {
  const existing = await supabaseAdmin
    .from("user_roles")
    .select("id", { count: "exact", head: true })
    .eq("role", "super_admin");
  if (existing.error) throw new Error(existing.error.message);

  if ((existing.count ?? 0) === 0) {
    const created = await supabaseAdmin.auth.admin.createUser({
      email: DEFAULT_ADMIN.email,
      password: DEFAULT_ADMIN.password,
      email_confirm: true,
      user_metadata: { full_name: "Super Admin", role: "super_admin" },
    });
    const userId = created.data.user?.id;
    if (userId) {
      const role = await supabaseAdmin
        .from("user_roles")
        .upsert({ user_id: userId, role: "super_admin" }, { onConflict: "user_id,role" });
      if (role.error) throw new Error(role.error.message);
      await supabaseAdmin.from("platform_settings").update({ default_admin_active: true }).eq("id", true);
    } else if (created.error) {
      console.error("[admin-bootstrap]", created.error.message);
    }
  }

  const settings = await supabaseAdmin
    .from("platform_settings")
    .select("default_admin_active")
    .eq("id", true)
    .maybeSingle();
  return settings.data?.default_admin_active
    ? { username: DEFAULT_ADMIN.username, password: DEFAULT_ADMIN.password }
    : null;
}
