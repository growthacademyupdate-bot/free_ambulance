import { createFileRoute } from "@tanstack/react-router";

import { AboutPage } from "@/views/about";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — MediConnect" },
      { name: "description", content: "What MediConnect is and how it connects patients, hospitals, ambulance owners and drivers." },
      { property: "og:title", content: "About — MediConnect" },
      { property: "og:description", content: "What MediConnect is and how it connects patients, hospitals, ambulance owners and drivers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AboutPage,
});
