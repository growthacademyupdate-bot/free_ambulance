import { createFileRoute } from "@tanstack/react-router";

import { DemoRoleDashboard } from "@/components/dash/DemoRoleDashboard";

export const Route = createFileRoute("/_authenticated/patient")({
  component: PatientDashboard,
});

function PatientDashboard() {
  return <DemoRoleDashboard dashboardRole="patient" />;
}
