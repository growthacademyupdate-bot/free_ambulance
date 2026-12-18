import { Ambulance, Hospital, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Section, SiteLayout } from "@/components/site/SiteLayout";
import { AppLink } from "@/lib/navigation";

const POINTS = [
  { icon: Hospital, title: "Verified hospitals", text: "Every hospital partner is checked by the MediConnect team before it is listed." },
  { icon: Ambulance, title: "Six ambulance categories", text: "Basic, BLS, ALS, ICU, Neonatal and Cardiac, each with its own clear fare." },
  { icon: ShieldCheck, title: "Checked partners", text: "Ambulance owners and drivers are approved only after their documents are verified." },
];

export function HomePage() {
  return (
    <SiteLayout>
      <section className="bg-hero text-primary-foreground">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <div>
            <h1 className="text-4xl font-extrabold sm:text-5xl">Hospitals and ambulances, connected.</h1>
            <p className="mt-4 max-w-xl text-lg text-primary-foreground/85">
              MediConnect brings patients, hospitals, ambulance owners and drivers onto one platform.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="secondary">
                <AppLink to="/register">Create an account</AppLink>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
                <AppLink to="/auth">Login</AppLink>
              </Button>
            </div>
          </div>
          <img
            src="/hero.jpg"
            alt="An ambulance at a hospital emergency entrance"
            width={1448}
            height={1086}
            fetchPriority="high"
            className="aspect-[4/3] w-full rounded-2xl object-cover shadow-soft"
          />
        </div>
      </section>
      <Section>
        <div className="grid gap-5 md:grid-cols-3">
          {POINTS.map((p) => (
            <Card key={p.title}>
              <CardContent className="p-6">
                <p.icon className="size-6 text-teal" />
                <h2 className="mt-3 text-lg font-bold">{p.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{p.text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </Section>
    </SiteLayout>
  );
}
