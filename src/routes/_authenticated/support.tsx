import { createFileRoute } from "@tanstack/react-router";

import { AdminSupportPage } from "@/components/dash/AdminDemoPages";

export const Route = createFileRoute("/_authenticated/support")({
  component: AdminSupportPage,
});
