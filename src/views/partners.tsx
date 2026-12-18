import { Ambulance, Gift, Hospital, IdCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHero, Section, SiteLayout } from "@/components/site/SiteLayout";
import { AppLink } from "@/lib/navigation";

const partners = [
  { role: "hospital", title: "Hospitals", text: "Receive referrals and manage ambulance arrivals.", icon: Hospital },
  { role: "provider", title: "Ambulance owners", text: "Register vehicles, fares and verified drivers.", icon: Ambulance },
  { role: "driver", title: "Ambulance drivers", text: "Receive trips and track completed journeys.", icon: IdCard },
  { role: "referral", title: "Referral partners", text: "Refer patients and earn qualifying commissions.", icon: Gift },
] as const;

export function PartnersPage() {
  return (
    <SiteLayout>
      <PageHero title="Partner with MediConnect" lead="Hospital, ambulance, driver and referral partner programs are available in one platform." />
      <Section>
        <div className="grid gap-5 md:grid-cols-2">
          {partners.map((partner) => (
            <Card key={partner.role}><CardContent className="p-6">
              <partner.icon className="size-6 text-teal" />
              <h2 className="mt-3 font-bold">{partner.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{partner.text}</p>
              <Button asChild variant="outline" className="mt-4"><AppLink to="/register" search={{ role: partner.role }}>Register</AppLink></Button>
            </CardContent></Card>
          ))}
        </div>
      </Section>
    </SiteLayout>
  );
}
