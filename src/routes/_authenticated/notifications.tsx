import { createFileRoute } from "@tanstack/react-router";

import { AdminNotificationsPage } from "@/components/dash/AdminDemoPages";

export const Route = createFileRoute("/_authenticated/notifications")({
  component: AdminNotificationsPage,
});
