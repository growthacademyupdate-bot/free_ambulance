import { createFileRoute } from "@tanstack/react-router";

import { AdminWalletPage } from "@/components/dash/AdminDemoPages";

export const Route = createFileRoute("/_authenticated/wallet")({
  component: AdminWalletPage,
});
