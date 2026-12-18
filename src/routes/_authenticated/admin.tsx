import { createFileRoute } from "@tanstack/react-router";

import { AdminDemoPanel } from "@/components/dash/AdminDemoPanel";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminDashboard,
});

function AdminDashboard() {
  return <AdminDemoPanel showRegistrations />;
}
