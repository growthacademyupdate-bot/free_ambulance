import { useEffect, useState, type FormEvent } from "react";
import {
  Ambulance,
  Check,
  Clock3,
  Hospital,
  MapPin,
  Plus,
  RotateCcw,
  ShieldAlert,
  X,
} from "lucide-react";
import { PageHeader, StatCard, StatusBadge } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  CommissionSettings,
  DemoRegistrationApprovals,
  DriverAssignment,
} from "@/components/dash/AdminDemoControls";
import { AdminRegistrationManagement } from "@/components/dash/AdminRegistrationManagement";
import { AdminDriverManagement } from "@/components/dash/AdminDriverManagement";
import {
  assignDemoDriver,
  DEMO_INITIAL_STORE,
  getAvailableDemoAmbulances,
  reviewDemoAmbulance,
  reviewDemoDriver,
  reviewDemoHospitalApplication,
  reviewDemoProvider,
  updateDemoSettings,
  useDemoStore,
  type DemoHospital,
  type DemoStore,
} from "@/lib/demo-marketplace";
import { useAppLocation } from "@/lib/navigation";

type AdminTab = "overview" | "hospitals" | "ambulances" | "drivers" | "bookings" | "registrations" | "approvals";

const TABS: Array<{ id: AdminTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "hospitals", label: "Hospitals" },
  { id: "ambulances", label: "Ambulances" },
  { id: "drivers", label: "Drivers" },
  { id: "bookings", label: "Bookings" },
  { id: "registrations", label: "Registrations" },
];

const DEMO_TABS: Array<{ id: AdminTab; label: string }> = [
  ...TABS.filter((tab) => tab.id !== "registrations"),
  { id: "approvals", label: "Approvals" },
];

function tabFromHash(hash: string, tabs: Array<{ id: AdminTab; label: string }>): AdminTab | null {
  const match = tabs.find((tab) => tab.id === hash.replace(/^#/, ""));
  return match?.id ?? null;
}

function formText(form: FormData, name: string, fallback = "") {
  const value = form.get(name);
  return typeof value === "string" ? value : fallback;
}

export function AdminDemoPanel({
  showSectionNavigation = false,
  showRegistrations = false,
}: {
  showSectionNavigation?: boolean;
  showRegistrations?: boolean;
}) {
  const [store, updateStore] = useDemoStore();
  const { hash } = useAppLocation();
  const [tab, setTab] = useState<AdminTab>("overview");
  const tabs = showSectionNavigation ? DEMO_TABS : TABS;
  useEffect(() => {
    setTab(tabFromHash(hash, tabs) ?? "overview");
  }, [hash, tabs]);
  const pending = store.bookings.filter((booking) => booking.status === "pending_approval");
  const bookedAmbulanceIds = new Set(
    store.bookings
      .filter((booking) => booking.status !== "rejected")
      .map((booking) => booking.ambulanceId),
  );
  const bookedAmbulances = bookedAmbulanceIds.size;
  const availableAmbulances = getAvailableDemoAmbulances(store).length;

  function addHospital(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = formText(form, "name").trim();
    const area = formText(form, "area").trim();
    const city = formText(form, "city").trim();
    const phone = formText(form, "phone").trim();
    if (!name || !area || !city || !phone) return;

    const hospital: DemoHospital = {
      id: `hospital-${store.hospitals.length + 1}`,
      name,
      area,
      city,
      state: formText(form, "state", "Telangana").trim(),
      phone,
      beds: Number(formText(form, "beds", "0")),
      specialties: formText(form, "specialties")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      status: "approved",
    };
    updateStore((current) => ({ ...current, hospitals: [hospital, ...current.hospitals] }));
    event.currentTarget.reset();
    selectTab("hospitals");
  }

  function setBookingStatus(id: string, status: "approved" | "rejected") {
    updateStore((current) => {
      const bookings = current.bookings.map((booking) =>
        booking.id === id ? { ...booking, status } : booking,
      );
      const updatedBooking = bookings.find((booking) => booking.id === id);
      const ambulanceHadRequest = current.bookings.some(
        (booking) =>
          booking.ambulanceId === updatedBooking?.ambulanceId &&
          booking.status !== "rejected",
      );
      const ambulanceStillBooked = bookings.some(
        (booking) =>
          booking.ambulanceId === updatedBooking?.ambulanceId &&
          booking.status !== "rejected",
      );
      return {
        ...current,
        bookings,
        ambulances: current.ambulances.map((ambulance) =>
          ambulance.id === updatedBooking?.ambulanceId
            ? {
                ...ambulance,
                available: ambulanceStillBooked
                  ? false
                  : ambulanceHadRequest || ambulance.available,
              }
            : ambulance,
        ),
      };
    });
  }

  function setHospitalApplicationStatus(id: string, status: "approved" | "rejected") {
    updateStore((current) => reviewDemoHospitalApplication(current, id, status));
  }

  function setAmbulanceVerification(id: string, status: "verified" | "rejected") {
    updateStore((current) => reviewDemoAmbulance(current, id, status));
  }

  function setBookingDriver(bookingId: string, driverId: string) {
    updateStore((current) => assignDemoDriver(current, bookingId, driverId));
  }

  function setDemoProviderStatus(id: string, status: "approved" | "rejected") {
    updateStore((current) => reviewDemoProvider(current, id, status));
  }

  function setDemoDriverStatus(id: string, status: "verified" | "rejected") {
    updateStore((current) => reviewDemoDriver(current, id, status));
  }

  function saveCommissionSettings(percentages: DemoStore["settings"]["commissionPercentages"]) {
    updateStore((current) => updateDemoSettings(current, percentages));
  }

  function resetDemo() {
    updateStore(() => DEMO_INITIAL_STORE);
  }

  function selectTab(next: AdminTab) {
    setTab(next);
    if (typeof window !== "undefined" && window.location.hash !== `#${next}`) {
      window.location.hash = next;
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin operations"
        description="Demo control room for hospital partners, drivers, ambulance availability and booking requests."
        actions={
          <Button type="button" variant="outline" onClick={resetDemo}>
            <RotateCcw className="mr-2 size-4" /> Reset demo data
          </Button>
        }
      />
      <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
        <ShieldAlert className="mt-0.5 size-5 shrink-0 text-amber-700" />
        <p>
          <strong>Demo mode.</strong> Hospital, ambulance, driver and booking records are stored only in
          this browser. {showRegistrations ? "Provider registrations below are read from account records." : "No real hospital, ambulance, patient or dispatch is affected."}
        </p>
      </div>

      {showSectionNavigation ? (
        <nav className="flex flex-wrap gap-2" aria-label="Admin sections">
          {tabs.map((item) => (
            <Button
              key={item.id}
              type="button"
              variant={tab === item.id ? "default" : "outline"}
              onClick={() => selectTab(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </nav>
      ) : null}

      {tab === "overview" ? (
        <Overview
          hospitals={store.hospitals.length}
          ambulances={store.ambulances.length}
          availableAmbulances={availableAmbulances}
          bookedAmbulances={bookedAmbulances}
          bookingCount={store.bookings.length}
          pending={pending.length}
          store={store}
          onStatusChange={setBookingStatus}
          onAssignDriver={setBookingDriver}
          onSaveCommissions={saveCommissionSettings}
          onShowBookings={() => selectTab("bookings")}
        />
      ) : null}
      {tab === "hospitals" ? (
        <HospitalManagement
          hospitals={store.hospitals}
          applications={store.hospitalApplications}
          onAdd={addHospital}
          onReview={setHospitalApplicationStatus}
        />
      ) : null}
      {tab === "ambulances" ? (
        <AmbulanceManagement
          ambulances={store.ambulances}
          bookings={store.bookings}
          onReview={setAmbulanceVerification}
        />
      ) : null}
      {tab === "drivers" ? (
        <AdminDriverManagement store={store} onReview={setDemoDriverStatus} />
      ) : null}
      {tab === "bookings" ? (
        <BookingManagement
          store={store}
          onStatusChange={setBookingStatus}
          onAssignDriver={setBookingDriver}
        />
      ) : null}
      {tab === "approvals" && showSectionNavigation ? (
        <DemoRegistrationApprovals
          providers={store.providers}
          drivers={store.drivers}
          onReviewProvider={setDemoProviderStatus}
          onReviewDriver={setDemoDriverStatus}
        />
      ) : null}
      {tab === "registrations" && !showSectionNavigation ? (
        <AdminRegistrationManagement
          store={store}
          onReviewProvider={setDemoProviderStatus}
          onReviewDriver={setDemoDriverStatus}
        />
      ) : null}
    </div>
  );
}
function Overview({
  hospitals,
  ambulances,
  availableAmbulances,
  bookedAmbulances,
  bookingCount,
  pending,
  store,
  onStatusChange,
  onAssignDriver,
  onSaveCommissions,
  onShowBookings,
}: {
  hospitals: number;
  ambulances: number;
  availableAmbulances: number;
  bookedAmbulances: number;
  bookingCount: number;
  pending: number;
  store: DemoStore;
  onStatusChange: (id: string, status: "approved" | "rejected") => void;
  onAssignDriver: (bookingId: string, driverId: string) => void;
  onSaveCommissions: (percentages: DemoStore["settings"]["commissionPercentages"]) => void;
  onShowBookings: () => void;
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Hospital partners" value={hospitals} hint="Demo partner directory" icon={<Hospital className="size-5 text-teal" />} />
        <StatCard label="Ambulances" value={ambulances} hint={`${availableAmbulances} currently available`} icon={<Ambulance className="size-5 text-teal" />} />
        <StatCard label="Booked vehicles" value={bookedAmbulances} hint="Unique ambulances with demo bookings" icon={<MapPin className="size-5 text-teal" />} />
        <StatCard label="Bookings" value={bookingCount} hint={`${pending} awaiting admin approval`} icon={<Clock3 className="size-5 text-teal" />} />
      </div>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle className="text-lg">Booking approval queue</CardTitle>
          <Button type="button" variant="outline" onClick={onShowBookings}>View all</Button>
        </CardHeader>
        <CardContent>
          <BookingList
            bookings={store.bookings.filter((booking) => booking.status === "pending_approval")}
            drivers={store.drivers}
            onStatusChange={onStatusChange}
            onAssignDriver={onAssignDriver}
            empty="No demo requests are waiting for approval."
          />
        </CardContent>
      </Card>
      <CommissionSettings
        percentages={store.settings.commissionPercentages}
        onSave={onSaveCommissions}
      />
    </>
  );
}

function HospitalManagement({
  hospitals,
  applications,
  onAdd,
  onReview,
}: {
  hospitals: DemoHospital[];
  applications: DemoStore["hospitalApplications"];
  onAdd: (event: FormEvent<HTMLFormElement>) => void;
  onReview: (id: string, status: "approved" | "rejected") => void;
}) {
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(18rem,0.7fr)]">
      <Card>
        <CardHeader><CardTitle>Hospital partners ({hospitals.length})</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {hospitals.map((hospital) => (
            <div key={hospital.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border p-4">
              <div>
                <p className="font-semibold">{hospital.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">{hospital.area}, {hospital.city}, {hospital.state}</p>
                <p className="mt-1 text-xs text-muted-foreground">{hospital.beds} beds · {hospital.specialties.join(", ") || "Specialties not listed"}</p>
              </div>
              <StatusBadge status={hospital.status} />
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Plus className="size-5" />Add demo hospital</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={onAdd} className="space-y-3">
            <Input name="name" placeholder="Hospital name" aria-label="Hospital name" required />
            <div className="grid grid-cols-2 gap-3">
              <Input name="area" placeholder="Area" aria-label="Area" required />
              <Input name="city" placeholder="City" aria-label="City" required />
            </div>
            <Input name="state" defaultValue="Telangana" placeholder="State" aria-label="State" required />
            <Input name="phone" type="tel" placeholder="Contact phone" aria-label="Contact phone" required />
            <Input name="beds" type="number" min="0" defaultValue="0" placeholder="Bed capacity" aria-label="Bed capacity" />
            <Input name="specialties" placeholder="Specialties, comma separated" aria-label="Specialties" />
            <Button type="submit" className="w-full">Add to demo directory</Button>
            <p className="text-xs text-muted-foreground">Sample record only; this does not create a real partner account.</p>
          </form>
        </CardContent>
      </Card>
      <Card className="xl:col-span-2">
        <CardHeader><CardTitle>Hospital applications ({applications.length}) · ₹5,000 simulated registration</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {applications.map((application) => (
            <div key={application.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
              <div>
                <p className="font-semibold">{application.name} <span className="text-sm font-normal text-muted-foreground">· {application.city}</span></p>
                <p className="text-sm text-muted-foreground">{application.adminName} · {application.email} · {application.phone}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {application.feePaid ? "Fee paid" : "Fee unpaid"} · Payment {application.paymentId} · {application.specialties.join(", ")}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={application.status} />
                {application.status === "pending_approval" && application.feePaid ? (
                  <>
                    <Button type="button" size="sm" onClick={() => onReview(application.id, "approved")}>Approve</Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => onReview(application.id, "rejected")}>Reject</Button>
                  </>
                ) : null}
              </div>
            </div>
          ))}
          {!applications.length ? <p className="text-sm text-muted-foreground">No hospital applications yet.</p> : null}
        </CardContent>
      </Card>
    </div>
  );
}

function AmbulanceManagement({
  ambulances,
  bookings,
  onReview,
}: {
  ambulances: DemoStore["ambulances"];
  bookings: DemoStore["bookings"];
  onReview: (id: string, status: "verified" | "rejected") => void;
}) {
  return (
    <Card>
      <CardHeader><CardTitle>Ambulance fleet ({ambulances.length})</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {ambulances.map((ambulance) => {
          const bookingCount = bookings.filter(
            (booking) =>
              booking.ambulanceId === ambulance.id &&
              booking.status !== "rejected",
          ).length;
          return (
            <div key={ambulance.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
              <div>
                <p className="font-semibold">{ambulance.model}</p>
                <p className="text-sm text-muted-foreground">{ambulance.provider} · {ambulance.registration}</p>
                <p className="mt-1 text-xs text-muted-foreground">{ambulance.city} · {bookingCount} demo bookings</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={ambulance.verificationStatus} />
                <StatusBadge status={ambulance.available ? "available" : "unavailable"} />
                <StatusBadge status={bookingCount ? "booked" : "unbooked"} />
                {ambulance.verificationStatus === "pending" && ambulance.documentsSubmitted ? (
                  <>
                    <Button type="button" size="sm" onClick={() => onReview(ambulance.id, "verified")}>Verify</Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => onReview(ambulance.id, "rejected")}>Reject</Button>
                  </>
                ) : null}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function BookingManagement({
  store,
  onStatusChange,
  onAssignDriver,
}: {
  store: DemoStore;
  onStatusChange: (id: string, status: "approved" | "rejected") => void;
  onAssignDriver: (bookingId: string, driverId: string) => void;
}) {
  return (
    <Card>
      <CardHeader><CardTitle>Ambulance booking requests ({store.bookings.length})</CardTitle></CardHeader>
      <CardContent>
        <BookingList
          bookings={store.bookings}
          drivers={store.drivers}
          onStatusChange={onStatusChange}
          onAssignDriver={onAssignDriver}
          empty="No demo bookings yet. Submit a request from the Ambulances page."
          showAll
        />
      </CardContent>
    </Card>
  );
}

function BookingList({
  bookings,
  drivers,
  onStatusChange,
  onAssignDriver,
  empty,
  showAll = false,
}: {
  bookings: DemoStore["bookings"];
  drivers: DemoStore["drivers"];
  onStatusChange: (id: string, status: "approved" | "rejected") => void;
  onAssignDriver: (bookingId: string, driverId: string) => void;
  empty: string;
  showAll?: boolean;
}) {
  if (!bookings.length) return <p className="py-6 text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="space-y-3">
      {bookings.map((booking) => (
        <div key={booking.id} className="flex flex-col gap-3 rounded-lg border p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold">{booking.ambulanceModel}</p>
              <StatusBadge status={booking.status} />
            </div>
            <p className="text-sm text-muted-foreground">Pickup: {booking.pickup}</p>
            <p className="text-sm text-muted-foreground">Destination: {booking.hospitalName}</p>
            <p className="text-xs text-muted-foreground">ETA {booking.etaMinutes} min · Estimated fare ₹{booking.estimatedFare.toLocaleString("en-IN")}</p>
          </div>
          {(booking.status === "pending_approval" || showAll) ? (
            <div className="flex flex-wrap gap-2">
              {booking.status === "pending_approval" ? (
                <>
                  <Button type="button" size="sm" onClick={() => onStatusChange(booking.id, "approved")}>
                    <Check className="mr-1 size-4" /> Approve request
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => onStatusChange(booking.id, "rejected")}>
                    <X className="mr-1 size-4" /> Decline
                  </Button>
                </>
              ) : null}
              {showAll && booking.status === "approved" && !booking.driverId ? (
                <DriverAssignment
                  bookingId={booking.id}
                  drivers={drivers.filter((driver) => driver.status === "verified" && driver.available)}
                  onAssign={onAssignDriver}
                />
              ) : null}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
