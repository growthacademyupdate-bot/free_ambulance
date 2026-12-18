import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

import { DashboardLayout } from "@/components/dash/DashboardLayout";
import { mayVisitDashboard } from "@/lib/dashboard-access";
import { homeFor, sessionQuery } from "@/lib/session";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const { data: session, isError, isLoading, error, refetch } = useQuery(sessionQuery);

  useEffect(() => {
    if (isLoading || isError) return;
    if (!session) {
      window.location.replace("/auth");
      return;
    }
    if (!mayVisitDashboard(pathname, session)) {
      window.location.replace(
        pathname === "/admin" && session.isDemo ? "/admin-demo" : homeFor(session.roles),
      );
    }
  }, [isError, isLoading, pathname, session]);

  if (isError) {
    return (
      <main className="mx-auto max-w-xl p-8">
        <p role="alert" className="text-sm text-destructive">
          Could not verify your session{error instanceof Error ? `: ${error.message}` : "."}
        </p>
        <button className="mt-4 rounded-md border px-4 py-2 text-sm" onClick={() => void refetch()}>
          Try again
        </button>
      </main>
    );
  }

  if (isLoading || !session || !mayVisitDashboard(pathname, session)) {
    return (
      <p className="p-8 text-sm text-muted-foreground" role="status">
        Checking your dashboard access…
      </p>
    );
  }

  return (
    <DashboardLayout session={session}>
      <Outlet />
    </DashboardLayout>
  );
}
