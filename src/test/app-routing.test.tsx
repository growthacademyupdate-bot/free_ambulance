import { describe, expect, it } from "vitest";

import type { SessionInfo } from "@/lib/session";
import { mayVisitDashboard } from "@/lib/dashboard-access";

function session(overrides: Partial<SessionInfo> = {}): SessionInfo {
  return {
    userId: "user-1",
    email: "user@example.test",
    fullName: "Demo User",
    roles: [],
    ...overrides,
  };
}

describe("dashboard route access", () => {
  it("allows a driver on the driver dashboard and sends other roles away", () => {
    expect(mayVisitDashboard("/driver", session({ roles: ["driver"] }))).toBe(true);
    expect(mayVisitDashboard("/driver", session({ roles: ["patient"] }))).toBe(false);
  });

  it("does not allow a local demo admin onto the real admin dashboard", () => {
    expect(
      mayVisitDashboard("/admin", session({ roles: ["super_admin"], isDemo: true })),
    ).toBe(false);
    expect(
      mayVisitDashboard("/admin", session({ roles: ["super_admin"], isDemo: false })),
    ).toBe(true);
  });

  it("keeps shared account routes available to any signed-in role", () => {
    expect(mayVisitDashboard("/account", session({ roles: ["patient"] }))).toBe(true);
  });
});
