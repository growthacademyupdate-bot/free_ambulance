import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AppLink, AppNavigationProvider, buildHref } from "@/lib/navigation";

describe("application navigation", () => {
  it("preserves existing queries while adding defined values and a fragment", () => {
    expect(
      buildHref({
        to: "/auth?source=nav",
        search: { demoRole: "driver", optional: undefined },
        hash: "bookings",
      }),
    ).toBe("/auth?source=nav&demoRole=driver#bookings");
  });

  it("uses the active app router for unmodified internal links", () => {
    const navigate = vi.fn();
    render(
      <AppNavigationProvider value={{ pathname: "/", hash: "", navigate }}>
        <AppLink to="/admin">Open dashboard</AppLink>
      </AppNavigationProvider>,
    );

    fireEvent.click(screen.getByRole("link", { name: "Open dashboard" }));

    expect(navigate).toHaveBeenCalledWith("/admin");
  });
});
