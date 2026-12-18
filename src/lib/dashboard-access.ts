import type { Role } from "@/lib/format";
import type { SessionInfo } from "@/lib/session";

function requiredRoleForPath(pathname: string): Role | null {
  if (pathname.startsWith("/admin")) return "super_admin";
  if (pathname.startsWith("/hospital")) return "hospital";
  if (pathname.startsWith("/provider")) return "provider";
  if (pathname.startsWith("/driver")) return "driver";
  if (pathname.startsWith("/patient")) return "patient";
  if (pathname.startsWith("/referral")) return "referral";
  return null;
}

export function mayVisitDashboard(pathname: string, session: SessionInfo) {
  if (pathname === "/admin" && session.isDemo) return false;
  const role = requiredRoleForPath(pathname);
  return !role || session.roles.includes(role);
}
