import { createFileRoute } from "@tanstack/react-router";

import { RegisterPage } from "@/views/register";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Register — MediConnect" },
      { name: "description", content: "Create a MediConnect account as a patient, hospital, ambulance owner, driver or referral partner." },
      { property: "og:title", content: "Register — MediConnect" },
      { property: "og:description", content: "Create a MediConnect account as a patient, hospital, ambulance owner, driver or referral partner." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RegisterPage,
});
