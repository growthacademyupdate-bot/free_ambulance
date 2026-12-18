import { useState, type FormEvent } from "react";
import { IdCard, MapPin, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHero, Section, SiteLayout } from "@/components/site/SiteLayout";
import { registerDemoDriver, useDemoStore } from "@/lib/demo-platform";
import { AppLink } from "@/lib/navigation";

export function DriversPage() {
  const [store, updateStore] = useDemoStore();
  const [message, setMessage] = useState("");
  const verifiedDrivers = store.drivers.filter((driver) => driver.status === "verified");
  const approvedProviders = store.providers.filter((provider) => provider.status === "approved");

  function registerDriver(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => {
      const field = form.get(name);
      return typeof field === "string" ? field.trim() : "";
    };
    const providerId = value("providerId");
    const documentsSubmitted = form.get("documentsSubmitted") === "on";

    try {
      const next = registerDemoDriver(store, {
        providerId,
        fullName: value("fullName"),
        email: value("email"),
        phone: value("phone"),
        licenseNumber: value("licenseNumber"),
      }, documentsSubmitted);
      updateStore(() => next);
      setMessage("Driver registration saved. It will appear in the admin Drivers dashboard for verification.");
      event.currentTarget.reset();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not submit the demo registration.");
    }
  }

  return (
    <SiteLayout>
      <PageHero
        title="Drive with MediConnect"
        lead="Join a verified emergency transport network. Driver registrations are reviewed by the admin before you can receive demo trips."
      >
        <span className="inline-flex items-center gap-2 rounded-full bg-primary-foreground/15 px-4 py-2 text-sm font-semibold">
          <IdCard className="size-4" /> {verifiedDrivers.length} verified demo drivers
        </span>
      </PageHero>
      <Section>
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(20rem,0.9fr)]">
          <div>
            <h2 className="text-xl font-bold">Driver network</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Sample profiles are illustrative. Availability and trip assignments are managed in the demo dashboards.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {verifiedDrivers.map((driver) => {
                const provider = store.providers.find((item) => item.id === driver.providerId);
                return (
                  <Card key={driver.id}>
                    <CardContent className="flex items-start gap-3 p-4">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-teal">
                        <IdCard className="size-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold">{driver.fullName}</p>
                        <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                          <MapPin className="size-3.5" /> {provider?.city ?? "Hyderabad"}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">{provider?.name ?? "MediConnect partner"}</p>
                        <p className="mt-2 text-xs font-medium text-teal">
                          {driver.available ? "Available for demo trips" : "Currently assigned"}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          <Card id="driver-registration">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="size-5 text-teal" /> Register as a demo driver
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Submit your details and license for local demo review. No real account or dispatch is created.
              </p>
            </CardHeader>
            <CardContent>
              <form onSubmit={registerDriver} className="space-y-3">
                <Input name="fullName" placeholder="Full name" aria-label="Full name" required />
                <Input name="email" type="email" placeholder="Email address" aria-label="Email address" required />
                <Input name="phone" type="tel" placeholder="Phone number" aria-label="Phone number" required />
                <Input name="licenseNumber" placeholder="Driving license number" aria-label="Driving license number" required />
                <label className="block space-y-1.5 text-sm font-medium">
                  Ambulance provider
                  <select
                    name="providerId"
                    aria-label="Ambulance provider"
                    defaultValue={approvedProviders[0]?.id ?? ""}
                    required
                    disabled={!approvedProviders.length}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                  >
                    {approvedProviders.map((provider) => (
                      <option key={provider.id} value={provider.id}>{provider.name}</option>
                    ))}
                  </select>
                </label>
                <label className="flex items-start gap-2 text-sm">
                  <input name="documentsSubmitted" type="checkbox" className="mt-1" required />
                  I confirm my demo license details are ready for verification.
                </label>
                <Button type="submit" className="w-full" disabled={!approvedProviders.length}>
                  Submit for admin verification
                </Button>
                {message ? <p role="status" className="rounded-md bg-accent p-3 text-sm">{message}</p> : null}
                <p className="text-xs text-muted-foreground">
                  Applications stay in this browser and are visible in Admin → Drivers. New drivers remain unavailable until verified.
                </p>
                <Button asChild variant="outline" className="w-full">
                  <AppLink to="/register" search={{ role: "driver" }}>Create a full driver account instead</AppLink>
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </Section>
    </SiteLayout>
  );
}
