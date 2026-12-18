import { createFileRoute } from "@tanstack/react-router";

import { PartnersPage } from "@/views/partners";

export const Route = createFileRoute("/partners")({
  head: () => ({
    meta: [
      { title: "Partners — MediConnect" },
      { name: "description", content: "Join MediConnect as a hospital, ambulance owner, driver or referral partner." },
      { property: "og:title", content: "Partners — MediConnect" },
      { property: "og:description", content: "Join MediConnect as a hospital, ambulance owner, driver or referral partner." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PartnersPage,
});
