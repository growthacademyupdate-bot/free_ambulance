import { createFileRoute } from "@tanstack/react-router";

import { DemoRoleDashboard } from "@/components/dash/DemoRoleDashboard";

export const Route = createFileRoute("/_authenticated/provider")({
  component: ProviderDashboard,
});

function ProviderDashboard() {
  return <DemoRoleDashboard dashboardRole="provider" />;
}
