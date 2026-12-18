import { createFileRoute } from "@tanstack/react-router";

import { HomePage } from "@/views";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MediConnect — Hospitals and ambulance booking" },
      { name: "description", content: "Find hospitals and book verified ambulances with clear fares on MediConnect." },
      { property: "og:title", content: "MediConnect — Hospitals and ambulance booking" },
      { property: "og:description", content: "Find hospitals and book verified ambulances with clear fares on MediConnect." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HomePage,
});
