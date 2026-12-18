import { Mail, Phone } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { PageHero, Section, SiteLayout } from "@/components/site/SiteLayout";

export function ContactPage() {
  return (
    <SiteLayout>
      <PageHero title="Contact MediConnect" lead="Get help with accounts, partner verification, bookings and platform support." />
      <Section>
        <div className="grid gap-5 md:grid-cols-2">
          <Card><CardContent className="p-6"><Phone className="size-5 text-teal" /><h2 className="mt-3 font-bold">Emergency</h2><p className="mt-1 text-sm text-muted-foreground">For a life-threatening emergency, call 108.</p></CardContent></Card>
          <Card><CardContent className="p-6"><Mail className="size-5 text-teal" /><h2 className="mt-3 font-bold">Platform support</h2><p className="mt-1 text-sm text-muted-foreground">Use the Support page in your dashboard for account and booking help.</p></CardContent></Card>
        </div>
      </Section>
    </SiteLayout>
  );
}
