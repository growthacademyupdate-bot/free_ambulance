import { createFileRoute } from "@tanstack/react-router";

import { ContactPage } from "@/views/contact";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — MediConnect" },
      { name: "description", content: "Get in touch with the MediConnect team." },
      { property: "og:title", content: "Contact — MediConnect" },
      { property: "og:description", content: "Get in touch with the MediConnect team." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ContactPage,
});
