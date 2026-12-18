import { createFileRoute } from "@tanstack/react-router";

import { DemoRoleDashboard } from "@/components/dash/DemoRoleDashboard";

export const Route = createFileRoute("/_authenticated/referral")({
  component: ReferralDashboard,
});

function ReferralDashboard() {
  return <DemoRoleDashboard dashboardRole="referral" />;
}
