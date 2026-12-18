import { createFileRoute } from "@tanstack/react-router";

import { DemoRoleDashboard } from "@/components/dash/DemoRoleDashboard";

export const Route = createFileRoute("/_authenticated/driver")({
  component: DriverDashboard,
});

function DriverDashboard() {
  return <DemoRoleDashboard dashboardRole="driver" />;
}
