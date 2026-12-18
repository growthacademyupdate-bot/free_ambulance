import { useMemo, useState } from "react";
import { Ambulance, Clock3, LocateFixed, MapPin, ShieldCheck } from "lucide-react";
import { CATEGORY_LABEL } from "@/lib/format";
import {
  distanceKm,
  getAvailableDemoAmbulances,
  makeDemoBooking,
  useDemoStore,
} from "@/lib/demo-marketplace";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHero, Section, SiteLayout } from "@/components/site/SiteLayout";
import { AppLink } from "@/lib/navigation";

const DEMO_LOCATION = { latitude: 17.4425, longitude: 78.3915 };

export function AmbulancesPage() {
  const [store, updateStore] = useDemoStore();
  const [pickup, setPickup] = useState("Near Madhapur, Hyderabad");
  const [location, setLocation] = useState(DEMO_LOCATION);
  const [locationLabel, setLocationLabel] = useState("Demo location · Hyderabad");
  const [message, setMessage] = useState("");
  const hospitals = store.hospitals;
  const [hospitalId, setHospitalId] = useState(hospitals[0]?.id ?? "");
  const destination = hospitals.find((hospital) => hospital.id === hospitalId) ?? hospitals[0];
  const nearby = useMemo(
    () =>
      getAvailableDemoAmbulances(store)
        .map((ambulance) => ({
          ambulance,
          distance: distanceKm(location, {
            latitude: ambulance.latitude,
            longitude: ambulance.longitude,
          }),
        }))
        .toSorted((left, right) => left.distance - right.distance),
    [location, store],
  );

  function useMyLocation() {
    if (!navigator.geolocation) {
      setMessage("Your browser does not support location access. The Hyderabad demo location is still selected.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setLocationLabel("Your current location");
        setMessage("Nearby demo ambulances are now sorted from your current location.");
      },
      () => setMessage("Location access was not available. Showing ambulances near the Hyderabad demo location."),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  function requestAmbulance(ambulanceId: string) {
    if (!pickup.trim() || !destination) {
      setMessage("Enter your pickup point and select a destination hospital first.");
      return;
    }
    const ambulance = getAvailableDemoAmbulances(store).find((item) => item.id === ambulanceId);
    if (!ambulance) {
      setMessage("That demo vehicle is no longer available. Refresh the list and choose another.");
      return;
    }
    const booking = makeDemoBooking({
      pickup: pickup.trim(),
      hospitalName: destination.name,
      ambulance,
    });
    updateStore((current) => ({
      ...current,
      bookings: [booking, ...current.bookings],
      ambulances: current.ambulances.map((item) =>
        item.id === ambulance.id ? { ...item, available: false } : item,
      ),
    }));
    setMessage(`Demo request ${booking.id} sent. It is waiting for admin approval.`);
  }

  return (
    <SiteLayout>
      <PageHero
        title="An ambulance, just a few minutes away"
        lead="See available demo vehicles near your pickup point, compare estimated arrival times and request a ride."
      >
        <span className="inline-flex items-center gap-2 rounded-full bg-primary-foreground/15 px-4 py-2 text-sm font-semibold">
          <Ambulance className="size-4" /> {nearby.length} demo ambulances available
        </span>
      </PageHero>
      <Section>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
          <div className="space-y-4">
            <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold"><MapPin className="size-4 text-teal" /> {locationLabel}</p>
                <p className="mt-1 text-xs text-muted-foreground">Demo fleet positions are illustrative, not live GPS.</p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={useMyLocation}>
                <LocateFixed className="mr-2 size-4" /> Use my location
              </Button>
            </div>
            <div className="space-y-3">
              {nearby.map(({ ambulance, distance }, index) => (
                <Card key={ambulance.id} className={index === 0 ? "border-primary/40 shadow-soft" : ""}>
                  <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-teal">
                        <Ambulance className="size-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-bold">{ambulance.model}</h2>
                          {index === 0 ? <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">Nearest</span> : null}
                          <span className="rounded-full border px-2 py-0.5 text-[11px] font-semibold">DEMO</span>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">{ambulance.provider} · {CATEGORY_LABEL[ambulance.category]}</p>
                        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> {distance.toFixed(1)} km away</span>
                          <span className="inline-flex items-center gap-1"><Clock3 className="size-3.5" /> {ambulance.etaMinutes} min ETA</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end">
                      <div className="text-right">
                        <p className="font-bold">₹{ambulance.estimatedFare.toLocaleString("en-IN")}</p>
                        <p className="text-xs text-muted-foreground">estimated demo fare</p>
                      </div>
                      <Button type="button" onClick={() => requestAmbulance(ambulance.id)}>Request ambulance</Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {!nearby.length ? (
                <Card><CardContent className="p-6 text-sm text-muted-foreground">No demo vehicles are currently available. Check the admin dashboard to review requests or reset demo data.</CardContent></Card>
              ) : null}
            </div>
          </div>
          <Card>
            <CardContent className="space-y-4 p-5">
              <div>
                <p className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-5 text-teal" /> Request details</p>
                <p className="mt-1 text-sm text-muted-foreground">A demo request waits for admin approval before it can proceed.</p>
              </div>
              <label className="block space-y-1.5 text-sm font-medium">
                Pickup point
                <Input value={pickup} onChange={(event) => setPickup(event.target.value)} placeholder="Enter pickup area or address" />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                Destination hospital
                <select
                  value={destination?.id ?? ""}
                  onChange={(event) => setHospitalId(event.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
                  aria-label="Destination hospital"
                >
                  {hospitals.map((hospital) => <option key={hospital.id} value={hospital.id}>{hospital.name}</option>)}
                </select>
              </label>
              {message ? <p role="status" className="rounded-md bg-accent p-3 text-sm text-accent-foreground">{message}</p> : null}
              <p className="text-xs text-muted-foreground">Demo only: requests are saved to this browser. No real ambulance is dispatched.</p>
              <Button asChild variant="ghost" className="w-full"><AppLink to="/admin-demo">Preview the local admin demo</AppLink></Button>
              <Button asChild variant="outline" className="w-full"><AppLink to="/hospitals">Browse hospital partners</AppLink></Button>
            </CardContent>
          </Card>
        </div>
      </Section>
    </SiteLayout>
  );
}
