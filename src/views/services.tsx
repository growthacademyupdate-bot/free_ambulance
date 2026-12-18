import { Ambulance, Hospital, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHero, Section, SiteLayout } from "@/components/site/SiteLayout";
import { AppLink } from "@/lib/navigation";


const services = [
  { title: "Hospital referrals", text: "Coordinate patient referrals with verified hospital partners.", icon: Hospital },
  { title: "Ambulance booking", text: "Book the right vehicle category with a clear fare.", icon: Ambulance },
  { title: "Verified partners", text: "Work with hospitals, providers and drivers checked by MediConnect.", icon: ShieldCheck },
] as const;

export function ServicesPage() {
  return (
    <SiteLayout>
      <PageHero title="MediConnect services" lead="Hospitals and ambulances connected through one transparent, verified workflow." />
      <Section>
        <div className="grid gap-5 md:grid-cols-3">
          {services.map((service) => (
            <Card key={service.title}><CardContent className="p-6">
              <service.icon className="size-6 text-teal" />
              <h2 className="mt-3 text-lg font-bold">{service.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{service.text}</p>
            </CardContent></Card>
          ))}
        </div>
        <div className="mt-6"><Button asChild><AppLink to="/register">Get started</AppLink></Button></div>
      </Section>
    </SiteLayout>
  );
}
