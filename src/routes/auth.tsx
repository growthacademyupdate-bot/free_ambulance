import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import { getDefaultAdminLogin } from "@/lib/admin-bootstrap.functions";
import { AuthPage } from "@/views/auth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Login — MediConnect" },
      { name: "description", content: "Sign in to your MediConnect account to manage bookings, partners and earnings." },
      { property: "og:title", content: "Login — MediConnect" },
      { property: "og:description", content: "Sign in to your MediConnect account to manage bookings, partners and earnings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthRoute,
});

function AuthRoute() {
  const loadDefaultAdmin = useServerFn(getDefaultAdminLogin);
  return <AuthPage loadDefaultAdmin={() => loadDefaultAdmin()} />;
}
