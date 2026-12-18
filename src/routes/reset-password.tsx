import { createFileRoute } from "@tanstack/react-router";

import { ResetPasswordPage } from "@/views/reset-password";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset password — MediConnect" },
      { name: "description", content: "Choose a new password for your MediConnect account." },
      { property: "og:title", content: "Reset password — MediConnect" },
      { property: "og:description", content: "Choose a new password for your MediConnect account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});
