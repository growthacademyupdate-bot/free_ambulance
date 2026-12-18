import { createFileRoute } from "@tanstack/react-router";

import { AdminInvoicesPage } from "@/components/dash/AdminDemoPages";

export const Route = createFileRoute("/_authenticated/invoice")({
  component: AdminInvoicesPage,
});
