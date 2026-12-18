import { createFileRoute } from "@tanstack/react-router";

import { AdminAccountPage } from "@/components/dash/AdminDemoPages";

export const Route = createFileRoute("/_authenticated/account")({
  component: AdminAccountPage,
});
