import { createFileRoute } from "@tanstack/react-router";

import { ServicesPage } from "@/views/services";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: "Services — MediConnect" },
      { name: "description", content: "Hospital search, ambulance booking and partner services on MediConnect." },
      { property: "og:title", content: "Services — MediConnect" },
      { property: "og:description", content: "Hospital search, ambulance booking and partner services on MediConnect." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ServicesPage,
});
