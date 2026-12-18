import { createFileRoute } from "@tanstack/react-router";

import { DriversPage } from "@/views/drivers";

export const Route = createFileRoute("/drivers")({
  head: () => ({
    meta: [
      { title: "Drivers — MediConnect" },
      { name: "description", content: "Ambulance drivers on MediConnect and how drivers can join." },
      { property: "og:title", content: "Drivers — MediConnect" },
      { property: "og:description", content: "Ambulance drivers on MediConnect and how drivers can join." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DriversPage,
});
