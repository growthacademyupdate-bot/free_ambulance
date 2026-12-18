import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHero, Section, SiteLayout } from "@/components/site/SiteLayout";
import { AppLink } from "@/lib/navigation";

export function AboutPage() {
  return (
    <SiteLayout>
      <PageHero title="About MediConnect" lead="One connected platform for hospitals, ambulance partners, patients and referral partners." />
      <Section>
        <Card><CardContent className="p-6 text-sm leading-7 text-muted-foreground">
          MediConnect makes emergency and planned hospital transport easier to coordinate. We verify partners, publish clear ambulance fares and provide a shared workflow for bookings.
        </CardContent></Card>
        <div className="mt-6">
          <Button asChild><AppLink to="/register">Join MediConnect</AppLink></Button>
        </div>
      </Section>
    </SiteLayout>
  );
}
