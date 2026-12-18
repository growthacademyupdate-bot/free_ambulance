import { createFileRoute } from "@tanstack/react-router";

import { AdminDemoPage } from "@/views/admin-demo";

export const Route = createFileRoute("/admin-demo")({
  head: () => ({
    meta: [
      { title: "Local admin demo — MediConnect" },
      { name: "description", content: "Try the MediConnect admin panel with demo data saved in this browser." },
      { property: "og:title", content: "Local admin demo — MediConnect" },
      { property: "og:description", content: "Try the MediConnect admin panel with demo data saved in this browser." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminDemoPage,
});
