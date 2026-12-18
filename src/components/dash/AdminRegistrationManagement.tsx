import { DataTable, type Column } from "@/components/common";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DemoRegistrationApprovals } from "@/components/dash/AdminDemoControls";
import { getRegisteredDemoUsers } from "@/lib/demo-logins";
import { fmtDateTime } from "@/lib/format";
import { type DemoStore } from "@/lib/demo-marketplace";

interface ProviderRegistration {
  userId: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  registeredAt: string;
}

function getDemoProviderRegistrations(store: DemoStore): ProviderRegistration[] {
  const fromStore = store.providers.map((p) => ({
    userId: p.id,
    contactPerson: p.name,
    email: `${p.id}@mediconnect.local`,
    phone: p.phone,
    address: p.city,
    registeredAt: new Date().toISOString(),
  }));
  const fromSignups = getRegisteredDemoUsers()
    .filter((u) => u.role === "provider")
    .map((u) => ({
      userId: u.id,
      contactPerson: u.fullName,
      email: u.email,
      phone: u.phone || "—",
      address: "Demo Signup",
      registeredAt: new Date().toISOString(),
    }));
  return [...fromSignups, ...fromStore];
}

const REGISTRATION_COLUMNS: Column<ProviderRegistration>[] = [
  {
    header: "Contact person",
    cell: (registration) => (
      <div>
        <p className="font-medium">{registration.contactPerson}</p>
        <p className="text-xs text-muted-foreground">Provider account</p>
      </div>
    ),
  },
  { header: "Email", cell: (registration) => registration.email },
  { header: "Phone", cell: (registration) => registration.phone },
  { header: "Address", cell: (registration) => registration.address },
  { header: "Registered", cell: (registration) => fmtDateTime(registration.registeredAt) },
];

export function AdminRegistrationManagement({
  store,
  onReviewProvider,
  onReviewDriver,
}: {
  store: DemoStore;
  onReviewProvider: (id: string, status: "approved" | "rejected") => void;
  onReviewDriver: (id: string, status: "verified" | "rejected") => void;
}) {
  const registrations = getDemoProviderRegistrations(store);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ambulance provider registrations ({registrations.length})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Sample providers, drivers, and locally registered demo accounts are managed in browser storage.
        </p>
        <DemoRegistrationApprovals
          providers={store.providers}
          drivers={store.drivers}
          onReviewProvider={onReviewProvider}
          onReviewDriver={onReviewDriver}
        />
        <DataTable
          rows={registrations}
          columns={REGISTRATION_COLUMNS}
          rowKey={(registration) => registration.userId}
          empty="No provider registrations yet."
        />
      </CardContent>
    </Card>
  );
}
