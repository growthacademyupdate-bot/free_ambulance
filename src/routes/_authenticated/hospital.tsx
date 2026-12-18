import { createFileRoute } from "@tanstack/react-router";

import { DemoRoleDashboard } from "@/components/dash/DemoRoleDashboard";

export const Route = createFileRoute("/_authenticated/hospital")({
  component: HospitalDashboard,
});

function HospitalDashboard() {
  return <DemoRoleDashboard dashboardRole="hospital" />;
}
