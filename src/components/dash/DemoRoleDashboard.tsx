import { useState, type FormEvent, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Ambulance, ClipboardList, Gift, Hospital, Wallet } from "lucide-react";
import { PageHeader, StatCard } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  advanceDemoTrip,
  calculateDemoFare,
  makeDemoBooking,
  registerDemoAmbulance,
  simulateDemoBookingPayment,
  useDemoStore,
  type DemoAmbulance,
  type DemoBooking,
} from "@/lib/demo-platform";
import { getAvailableDemoAmbulances } from "@/lib/demo-marketplace";
import { CATEGORY_LABEL, inr, type Role } from "@/lib/format";
import { sessionQuery } from "@/lib/session";

type PartnerRole = Exclude<Role, "super_admin">;

const ROLE_COPY: Record<PartnerRole, { title: string; description: string }> = {
  hospital: {
    title: "Hospital partner dashboard",
    description: "Review incoming demo requests, see ambulance activity and track your partner wallet.",
  },
  provider: {
    title: "Ambulance owner dashboard",
    description: "Manage your demo fleet, submit vehicles for verification and track booking activity.",
  },
  driver: {
    title: "Driver dashboard",
    description: "View assigned demo trips, update trip progress and see your demo earnings.",
  },
  patient: {
    title: "Patient dashboard",
    description: "Request an ambulance, simulate payment after approval and follow trip progress.",
  },
  referral: {
    title: "Referral partner dashboard",
    description: "Track referred demo bookings, eligible incentives and your wallet transactions.",
  },
};

function DemoNotice() {
  return (
    <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
      Demo workspace: these sample records and interactions are stored in this browser only. Payments and trip tracking are simulated.
    </p>
  );
}

function RecordStatus({ children }: { children: string }) {
  return <span className="rounded-full border px-2.5 py-1 text-xs font-medium capitalize">{children.replaceAll("_", " ")}</span>;
}

function BookingRow({ booking, actions }: { booking: DemoBooking; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold">{booking.ambulanceModel}</p>
          <RecordStatus>{booking.status}</RecordStatus>
          <RecordStatus>{booking.tripStatus}</RecordStatus>
        </div>
        <p className="text-sm text-muted-foreground">{booking.id} · {booking.patientName}</p>
        <p className="text-sm text-muted-foreground">{booking.pickup} → {booking.hospitalName}</p>
        <p className="text-xs text-muted-foreground">{booking.category.toUpperCase()} · {inr(booking.estimatedFare)} · {booking.paymentStatus === "paid" ? "Paid in demo" : "Payment due"}</p>
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function DemoRoleDashboard({ dashboardRole }: { dashboardRole: PartnerRole }) {
  const { data: session } = useQuery(sessionQuery);
  const [store, updateStore] = useDemoStore();
  const [message, setMessage] = useState("");

  const hospital = store.hospitals[0];
  const provider = store.providers.find((item) => item.email === session?.email)
    ?? store.providers.find((item) => item.status === "approved");
  const driver = store.drivers.find((item) => item.email === session?.email)
    ?? (session?.isDemo
      ? store.drivers.find((item) => store.bookings.some((booking) =>
          booking.driverId === item.id && booking.status === "approved" &&
          booking.paymentStatus === "paid" && booking.tripStatus !== "completed"))
      : undefined)
    ?? store.drivers.find((item) => item.status === "verified");
  const referralPartner = store.referralPartners.find((item) => item.email === session?.email)
    ?? store.referralPartners.find((item) => item.status === "active");
  const patient = store.patients.find((item) => item.email === session?.email)
    ?? (session?.isDemo
      ? store.patients.find((candidate) => store.bookings.some((booking) =>
          booking.patientId === candidate.id && booking.status === "approved")) ?? store.patients[0]
      : undefined);
  const patientId = patient?.id ?? session?.userId ?? "patient-demo";
  const patientName = session?.fullName ?? patient?.fullName ?? "Demo patient";
  const dashboardBookings = dashboardRole === "hospital"
    ? store.bookings.filter((item) => item.hospitalId === hospital?.id || item.hospitalName === hospital?.name)
    : dashboardRole === "provider"
      ? store.bookings.filter((booking) => store.ambulances.some((ambulance) =>
          ambulance.providerId === provider?.id && ambulance.id === booking.ambulanceId))
      : dashboardRole === "driver"
        ? store.bookings.filter((item) => item.driverId === driver?.id)
        : dashboardRole === "referral"
          ? store.bookings.filter((item) => item.referralPartnerId === referralPartner?.id)
          : store.bookings.filter((item) => item.patientId === patientId);
  const ownerId = dashboardRole === "hospital" ? hospital?.id
    : dashboardRole === "provider" ? provider?.id
    : dashboardRole === "driver" ? driver?.id
    : dashboardRole === "referral" ? referralPartner?.id
    : patient?.id ?? "";
  const wallet = store.wallets.find((item) => item.ownerId === ownerId);
  const walletTransactions = store.walletTransactions
    .filter((item) => item.ownerId === ownerId)
    .toSorted((left, right) => right.createdAt.localeCompare(left.createdAt));
  const availableAmbulances = getAvailableDemoAmbulances(store);
  const pendingBookings = dashboardBookings.filter((item) => item.status === "pending_approval").length;
  const completedBookings = dashboardBookings.filter((item) => item.tripStatus === "completed").length;

  const copy = ROLE_COPY[dashboardRole];
  return (
    <div className="space-y-6">
      <PageHeader title={copy.title} description={copy.description} />
      <DemoNotice />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Demo wallet" value={inr(wallet?.balance ?? 0)} hint="Traceable local ledger" icon={<Wallet className="size-5 text-teal" />} />
        <StatCard label="Bookings" value={dashboardBookings.length} hint={`${pendingBookings} awaiting admin review`} icon={<ClipboardList className="size-5 text-teal" />} />
        <StatCard label="Available ambulances" value={availableAmbulances.length} hint="Verified demo vehicles only" icon={<Ambulance className="size-5 text-teal" />} />
        <StatCard label="Completed trips" value={completedBookings} hint="Eligible trips can earn incentives" icon={<Gift className="size-5 text-teal" />} />
      </div>
      {dashboardRole === "patient" ? (
        <PatientDashboard
          store={store}
          ambulances={availableAmbulances}
          updateStore={updateStore}
          patientId={patientId}
          patientName={patientName}
          message={message}
          setMessage={setMessage}
        />
      ) : null}
      {dashboardRole === "provider" ? (
        <ProviderDashboard store={store} updateStore={updateStore} identity={provider} message={message} setMessage={setMessage} />
      ) : null}
      {dashboardRole === "driver" ? (
        <DriverDashboard store={store} updateStore={updateStore} driverId={driver?.id ?? ""} />
      ) : null}
      {dashboardRole === "hospital" ? (
        <HospitalDashboard store={store} hospitalId={hospital?.id ?? ""} />
      ) : null}
      {dashboardRole === "referral" ? (
        <ReferralDashboard store={store} partnerId={referralPartner?.id ?? ""} />
      ) : null}
      <Card>
        <CardHeader><CardTitle>Recent wallet activity</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {walletTransactions.slice(0, 8).map((transaction) => (
            <div key={transaction.id} className="flex flex-wrap items-center justify-between gap-2 border-b pb-3 last:border-0 last:pb-0">
              <div>
                <p className="text-sm font-medium">{transaction.description}</p>
                <p className="text-xs text-muted-foreground">Reference: {transaction.referenceId}{transaction.bookingId ? ` · Booking ${transaction.bookingId}` : ""}</p>
              </div>
              <p className={transaction.type === "credit" ? "font-semibold text-success" : "font-semibold"}>
                {transaction.type === "credit" ? "+" : "−"}{inr(transaction.amount)}
              </p>
            </div>
          ))}
          {!walletTransactions.length ? <p className="text-sm text-muted-foreground">No demo wallet transactions yet.</p> : null}
        </CardContent>
      </Card>
    </div>
  );
}

function PatientDashboard({
  store,
  ambulances,
  updateStore,
  patientId,
  patientName,
  message,
  setMessage,
}: {
  store: ReturnType<typeof useDemoStore>[0];
  ambulances: DemoAmbulance[];
  updateStore: ReturnType<typeof useDemoStore>[1];
  patientId: string;
  patientName: string;
  message: string;
  setMessage: (value: string) => void;
}) {
  function createBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const pickupValue = form.get("pickup");
    const pickup = typeof pickupValue === "string" ? pickupValue.trim() : "";
    const ambulanceId = form.get("ambulance");
    const hospitalId = form.get("hospital");
    const referralCodeValue = form.get("referralCode");
    const referralCode = typeof referralCodeValue === "string" ? referralCodeValue.trim().toUpperCase() : "";
    const referralPartner = referralCode
      ? store.referralPartners.find((item) => item.referralCode === referralCode && item.status === "active")
      : undefined;
    if (!pickup) {
      setMessage("Enter a pickup point to request a demo ambulance.");
      return;
    }
    if (referralCode && !referralPartner) {
      setMessage("That demo referral code is not active. Check the code or leave it blank.");
      return;
    }
    const ambulance = store.ambulances.find((item) => item.id === ambulanceId && item.verificationStatus === "verified");
    const hospital = store.hospitals.find((item) => item.id === hospitalId && item.status === "approved");
    if (!ambulance || !hospital || !getAvailableDemoAmbulances(store).some((item) => item.id === ambulance.id)) {
      setMessage("The selected vehicle or hospital is no longer available. Refresh your selection.");
      return;
    }
    const fare = calculateDemoFare(ambulance.category, 12, store.settings);
    const booking = makeDemoBooking({
      pickup,
      hospitalName: hospital.name,
      hospitalId: hospital.id,
      ambulance: { ...ambulance, estimatedFare: fare },
      patientName,
      patientId,
      referralPartnerId: referralPartner?.id ?? null,
    });
    updateStore((current) => ({
      ...current,
      bookings: [booking, ...current.bookings],
      ambulances: current.ambulances.map((item) =>
        item.id === ambulance.id ? { ...item, available: false } : item),
    }));
    setMessage(`Request ${booking.id} created. Admin approval is required before demo checkout.`);
    event.currentTarget.reset();
  }

  function payForBooking(bookingId: string, method: FormDataEntryValue | null) {
    if (method !== "upi" && method !== "card" && method !== "netbanking") {
      setMessage("Select a supported demo payment method.");
      return;
    }
    updateStore((current) => simulateDemoBookingPayment(current, bookingId, method));
    setMessage(`Demo payment recorded for ${bookingId}. No real payment was processed.`);
  }

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <Card>
        <CardHeader>
          <CardTitle>Book an ambulance</CardTitle>
          <p className="text-sm text-muted-foreground">Distance-based estimated pricing · admin approval · simulated checkout.</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={createBooking} className="space-y-3">
            <label className="block space-y-1.5 text-sm font-medium">Pickup point<Input name="pickup" placeholder="Area or street address" required /></label>
            <label className="block space-y-1.5 text-sm font-medium">Destination hospital
              <select name="hospital" className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm" required defaultValue={store.hospitals.find((item) => item.status === "approved")?.id}>
                {store.hospitals.filter((item) => item.status === "approved").map((hospital) => <option key={hospital.id} value={hospital.id}>{hospital.name}</option>)}
              </select>
            </label>
            <label className="block space-y-1.5 text-sm font-medium">Verified ambulance
              <select name="ambulance" className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm" required disabled={!ambulances.length} defaultValue={ambulances[0]?.id}>
                {ambulances.map((ambulance) => <option key={ambulance.id} value={ambulance.id}>{ambulance.model} · {ambulance.etaMinutes} min · {inr(calculateDemoFare(ambulance.category, 12, store.settings))}</option>)}
              </select>
            </label>
            <Input name="referralCode" placeholder="Referral code (optional)" aria-label="Referral code (optional)" />
            <label className="block space-y-1.5 text-sm font-medium">Demo payment method
              <select name="paymentMethod" className="h-9 rounded-md border border-input bg-background px-3 text-sm">
                <option value="upi">UPI</option><option value="card">Card (demo)</option><option value="netbanking">Net banking</option>
              </select>
            </label>
            <Button type="submit" className="w-full" disabled={!ambulances.length}>Request demo ambulance</Button>
            {message ? <p role="status" className="rounded-md bg-accent p-3 text-sm">{message}</p> : null}
            <p className="text-xs text-muted-foreground">The displayed fare is calculated for a 12 km demo route; final charges are illustrative.</p>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Bookings and tracking ({store.bookings.filter((booking) => booking.patientId === patientId).length})</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {store.bookings.filter((booking) => booking.patientId === patientId).slice(0, 8).map((booking) => (
            <BookingRow key={booking.id} booking={booking} actions={
              booking.status === "approved" && booking.paymentStatus !== "paid" ? (
                <form onSubmit={(event) => {
                  event.preventDefault();
                  const method = new FormData(event.currentTarget).get("method");
                  payForBooking(booking.id, method);
                }} className="flex flex-wrap gap-2">
                  <select name="method" aria-label="Payment method" className="h-9 rounded-md border border-input bg-background px-2 text-sm"><option value="upi">UPI</option><option value="card">Card</option><option value="netbanking">Net banking</option></select>
                  <Button type="submit" size="sm">Pay {inr(booking.estimatedFare)}</Button>
                </form>
              ) : null
            } />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function ProviderDashboard({
  store,
  updateStore,
  identity,
  message,
  setMessage,
}: {
  store: ReturnType<typeof useDemoStore>[0];
  updateStore: ReturnType<typeof useDemoStore>[1];
  identity: ReturnType<typeof useDemoStore>[0]["providers"][number] | undefined;
  message: string;
  setMessage: (value: string) => void;
}) {
  const fleet = store.ambulances.filter((item) => item.providerId === identity?.id);
  const bookings = store.bookings.filter((booking) => fleet.some((item) => item.id === booking.ambulanceId));

  function addVehicle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!identity || identity.status !== "approved") {
      setMessage("An approved demo provider account is required to register a vehicle.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const documentsSubmitted = form.get("documentsSubmitted") === "on";
    if (!documentsSubmitted) {
      setMessage("Confirm that the required demo vehicle documents have been submitted.");
      return;
    }
    const category = form.get("category");
    if (category !== "basic" && category !== "bls" && category !== "als" && category !== "icu" && category !== "neonatal" && category !== "cardiac") {
      setMessage("Select a valid demo ambulance category.");
      return;
    }
    const model = form.get("model");
    const registration = form.get("registration");
    const city = form.get("city");
    if (typeof model !== "string" || typeof registration !== "string" || typeof city !== "string"
      || !model.trim() || !registration.trim() || !city.trim()) {
      setMessage("Enter the vehicle model, registration and city.");
      return;
    }
    const next = registerDemoAmbulance(store, {
      providerId: identity.id,
      provider: identity.name,
      model: model.trim(),
      registration: registration.trim(),
      category,
      city: city.trim(),
    }, true);
    updateStore(() => next);
    setMessage("Vehicle submitted for document verification and admin approval. It cannot receive bookings yet.");
    event.currentTarget.reset();
  }

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(18rem,0.7fr)_minmax(0,1.3fr)]">
      <Card>
        <CardHeader><CardTitle>Register a demo ambulance</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={addVehicle} className="space-y-3">
            <Input name="model" placeholder="Vehicle model" required />
            <Input name="registration" placeholder="Registration number" required />
            <Input name="city" placeholder="City" defaultValue="Hyderabad" required />
            <select name="category" aria-label="Ambulance category" className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
              {Object.entries(CATEGORY_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <label className="flex items-start gap-2 text-sm"><input name="documentsSubmitted" type="checkbox" className="mt-1" /> I have submitted the demo registration and insurance documents.</label>
            <Button type="submit" className="w-full">Submit for admin verification</Button>
            {message ? <p role="status" className="rounded-md bg-accent p-3 text-sm">{message}</p> : null}
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>My demo fleet and bookings</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {fleet.map((ambulance) => (
            <div key={ambulance.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
              <div><p className="font-semibold">{ambulance.model}</p><p className="text-sm text-muted-foreground">{ambulance.registration} · {ambulance.city}</p></div>
              <RecordStatus>{ambulance.verificationStatus}</RecordStatus>
            </div>
          ))}
          {!fleet.length ? <p className="text-sm text-muted-foreground">No demo vehicles are registered to this provider.</p> : null}
          {bookings.map((booking) => <BookingRow key={booking.id} booking={booking} />)}
        </CardContent>
      </Card>
    </div>
  );
}

function DriverDashboard({
  store,
  updateStore,
  driverId,
}: {
  store: ReturnType<typeof useDemoStore>[0];
  updateStore: ReturnType<typeof useDemoStore>[1];
  driverId: string;
}) {
  const driver = store.drivers.find((item) => item.id === driverId);
  const bookings = store.bookings.filter((item) => item.driverId === driverId);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Assigned trips · {driver?.fullName ?? "Demo driver"}</CardTitle>
        <p className="text-sm text-muted-foreground">Trip progression is enabled after admin approval, driver assignment and simulated payment.</p>
      </CardHeader>
      <CardContent className="space-y-3">
        {bookings.map((booking) => (
          <BookingRow key={booking.id} booking={booking} actions={
            booking.tripStatus !== "completed" && booking.paymentStatus === "paid" ? (
              <Button type="button" size="sm" onClick={() => updateStore((current) => advanceDemoTrip(current, booking.id))}>
                Update trip status
              </Button>
            ) : null
          } />
        ))}
        {!bookings.length ? <p className="text-sm text-muted-foreground">No trips assigned to this demo driver yet. Admins can assign a verified, available driver from Bookings.</p> : null}
      </CardContent>
    </Card>
  );
}

function HospitalDashboard({ store, hospitalId }: { store: ReturnType<typeof useDemoStore>[0]; hospitalId: string }) {
  const hospital = store.hospitals.find((item) => item.id === hospitalId);
  const bookings = store.bookings.filter((booking) => booking.hospitalId === hospitalId || booking.hospitalName === hospital?.name);
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Hospital className="size-5 text-teal" />{hospital?.name ?? "Demo hospital"}</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap gap-3 text-sm text-muted-foreground">
          <span>{hospital?.area}, {hospital?.city}</span><span>{hospital?.beds} beds</span><RecordStatus>{hospital?.status ?? "pending_approval"}</RecordStatus>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Incoming ambulance bookings ({bookings.length})</CardTitle></CardHeader>
        <CardContent className="space-y-3">{bookings.map((booking) => <BookingRow key={booking.id} booking={booking} />)}
          {!bookings.length ? <p className="text-sm text-muted-foreground">No demo bookings are addressed to this hospital yet.</p> : null}
        </CardContent>
      </Card>
    </div>
  );
}

function ReferralDashboard({ store, partnerId }: { store: ReturnType<typeof useDemoStore>[0]; partnerId: string }) {
  const partner = store.referralPartners.find((item) => item.id === partnerId);
  const bookings = store.bookings.filter((item) => item.referralPartnerId === partnerId);
  const incentives = store.walletTransactions.filter((item) =>
    item.ownerId === partnerId && item.category === "commission" && item.type === "credit",
  );
  const totalEarned = incentives.reduce((sum, item) => sum + item.amount, 0);
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Gift className="size-5 text-teal" />Your referral code</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div><p className="text-2xl font-bold tracking-wider">{partner?.referralCode ?? "DEMOCARE"}</p><p className="mt-1 text-sm text-muted-foreground">Share this code on new demo bookings.</p></div>
          <div className="text-sm"><p>{bookings.length} tracked bookings</p><p>{inr(totalEarned)} eligible demo incentives</p></div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Referral activity</CardTitle></CardHeader>
        <CardContent className="space-y-3">{bookings.map((booking) => <BookingRow key={booking.id} booking={booking} />)}
          {!bookings.length ? <p className="text-sm text-muted-foreground">No bookings use this demo partner code yet. Enter it during patient checkout to begin tracking.</p> : null}
        </CardContent>
      </Card>
    </div>
  );
}
