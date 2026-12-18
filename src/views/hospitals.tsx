import { useMemo, useState, type FormEvent } from "react";
import { Hospital, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHero, Section, SiteLayout } from "@/components/site/SiteLayout";
import { inr } from "@/lib/format";
import { createDemoHospitalApplication, useDemoStore } from "@/lib/demo-platform";
import { AppLink } from "@/lib/navigation";

export function HospitalsPage() {
  const [store, updateStore] = useDemoStore();
  const [city, setCity] = useState("");
  const [applicationMessage, setApplicationMessage] = useState("");
  const hospitals = useMemo(
    () =>
      store.hospitals.filter((hospital) =>
        hospital.status === "approved" &&
        `${hospital.city} ${hospital.area} ${hospital.name}`
          .toLowerCase()
          .includes(city.trim().toLowerCase()),
      ),
    [city, store.hospitals],
  );

  function applyAsHospital(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (key: string) => {
      const field = form.get(key);
      return typeof field === "string" ? field.trim() : "";
    };
    const paymentMethod = value("paymentMethod");
    if (paymentMethod !== "upi" && paymentMethod !== "card" && paymentMethod !== "netbanking") {
      setApplicationMessage("Choose a valid demo payment method.");
      return;
    }
    const application = createDemoHospitalApplication(store, {
      name: value("hospitalName"),
      adminName: value("adminName"),
      email: value("email"),
      phone: value("phone"),
      address: value("address"),
      city: value("applicationCity"),
      state: value("state"),
      beds: Number(value("beds")),
      specialties: value("specialties").split(",").map((specialty) => specialty.trim()).filter(Boolean),
    }, paymentMethod);
    updateStore(() => application);
    setApplicationMessage("Demo payment recorded. Your hospital application is now waiting for admin approval.");
    event.currentTarget.reset();
  }

  return (
    <SiteLayout>
      <PageHero
        title="Our hospital network"
        lead="Explore hospitals partnered with MediConnect and find care close to your community."
      >
        <span className="inline-flex items-center gap-2 rounded-full bg-primary-foreground/15 px-4 py-2 text-sm font-semibold">
        <Hospital className="size-4" /> {hospitals.length} hospital partners in this demo
        </span>
      </PageHero>
      <Section>
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold">Hospitals near you</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Sample partner listings for the local demo. Search by hospital, area or city.
            </p>
          </div>
          <Input
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="Search hospitals or city"
            aria-label="Search hospitals or city"
            className="sm:max-w-xs"
          />
        </div>
        {hospitals.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {hospitals.map((hospital) => (
              <Card key={hospital.id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-teal">
                      <Hospital className="size-5" />
                    </div>
                    <span className="rounded-full border border-teal/30 bg-teal/10 px-2.5 py-1 text-xs font-semibold text-teal">
                      Demo partner
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold">{hospital.name}</h3>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MapPin className="size-4 shrink-0" /> {hospital.area}, {hospital.city}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {hospital.specialties.map((specialty) => (
                      <span key={specialty} className="rounded-md bg-muted px-2 py-1 text-xs">
                        {specialty}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t pt-4 text-sm">
                    <span className="text-muted-foreground">{hospital.beds} beds</span>
                    <a href={`tel:${hospital.phone}`} className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
                      <Phone className="size-4" /> Call
                    </a>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <p className="rounded-lg border p-6 text-sm text-muted-foreground">
            No demo hospitals match that search. Try another city or area.
          </p>
        )}
        <Card id="hospital-application" className="mt-10">
          <CardHeader>
            <CardTitle>Apply to join the hospital network</CardTitle>
            <p className="text-sm text-muted-foreground">Complete the simulated {inr(store.settings.hospitalRegistrationFee)} registration payment. Admin approval is required before your hospital is listed.</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={applyAsHospital} className="grid gap-3 sm:grid-cols-2">
              <Input name="hospitalName" placeholder="Hospital name" aria-label="Hospital name" required />
              <Input name="adminName" placeholder="Administrator name" aria-label="Administrator name" required />
              <Input name="email" type="email" placeholder="Contact email" aria-label="Contact email" required />
              <Input name="phone" type="tel" placeholder="Contact phone" aria-label="Contact phone" required />
              <Input name="address" placeholder="Street address" aria-label="Street address" required />
              <Input name="applicationCity" placeholder="City" aria-label="City" required />
              <Input name="state" defaultValue="Telangana" placeholder="State" aria-label="State" required />
              <Input name="beds" type="number" min="0" placeholder="Bed capacity" aria-label="Bed capacity" required />
              <Input name="specialties" placeholder="Specialties, comma separated" aria-label="Specialties" className="sm:col-span-2" required />
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                Simulated payment method
                <select name="paymentMethod" defaultValue="upi" className="h-9 rounded-md border border-input bg-background px-3">
                  <option value="upi">UPI</option>
                  <option value="card">Card (demo)</option>
                  <option value="netbanking">Net banking</option>
                </select>
              </label>
              <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <Button type="submit">Pay {inr(store.settings.hospitalRegistrationFee)} &amp; submit application</Button>
                <Button asChild variant="outline"><AppLink to="/register" search={{ role: "hospital" }}>Create account instead</AppLink></Button>
              </div>
              <p className="text-xs text-muted-foreground sm:col-span-2">Demo only. No real payment is processed; the simulated transaction is reconciled locally.</p>
              {applicationMessage ? <p role="status" className="rounded-md bg-accent p-3 text-sm sm:col-span-2">{applicationMessage}</p> : null}
            </form>
          </CardContent>
        </Card>
      </Section>
    </SiteLayout>
  );
}
