import { createFileRoute } from "@tanstack/react-router";

import { HospitalsPage } from "@/views/hospitals";

export const Route = createFileRoute("/hospitals")({
  head: () => ({
    meta: [
      { title: "Hospitals — MediConnect" },
      { name: "description", content: "Find hospitals listed on MediConnect." },
      { property: "og:title", content: "Hospitals — MediConnect" },
      { property: "og:description", content: "Find hospitals listed on MediConnect." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HospitalsPage,
});
