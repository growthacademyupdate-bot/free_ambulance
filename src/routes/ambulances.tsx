import { createFileRoute } from "@tanstack/react-router";

import { AmbulancesPage } from "@/views/ambulances";

export const Route = createFileRoute("/ambulances")({
  head: () => ({
    meta: [
      { title: "Book an ambulance — MediConnect" },
      { name: "description", content: "Compare verified ambulances and book one with a clear fare on MediConnect." },
      { property: "og:title", content: "Book an ambulance — MediConnect" },
      { property: "og:description", content: "Compare verified ambulances and book one with a clear fare on MediConnect." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AmbulancesPage,
});
