import { useQuery } from "@tanstack/react-query";
import { DataTable, type Column } from "@/components/common";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DemoRegistrationApprovals } from "@/components/dash/AdminDemoControls";
import { supabase } from "@/integrations/supabase/client";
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

async function fetchProviderRegistrations(): Promise<ProviderRegistration[]> {
  const { data: roles, error: rolesError } = await supabase
    .from("user_roles")
    .select("user_id, created_at")
    .eq("role", "provider")
    .order("created_at", { ascending: false });
  if (rolesError) throw new Error(rolesError.message);
  if (roles.length === 0) return [];

  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("id, full_name, email, phone, address, city, state")
    .in("id", roles.map((role) => role.user_id));
  if (profilesError) throw new Error(profilesError.message);

  const profilesById = new Map(profiles.map((profile) => [profile.id, profile]));
  return roles.map((role) => {
    const profile = profilesById.get(role.user_id);
    return {
      userId: role.user_id,
      contactPerson: profile?.full_name || "Profile details unavailable",
      email: profile?.email || "—",
      phone: profile?.phone || "—",
      address: [profile?.address, profile?.city, profile?.state].filter(Boolean).join(", ") || "—",
      registeredAt: role.created_at,
    };
  });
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
  const registrationsQuery = useQuery({
    queryKey: ["admin-provider-registrations"],
    queryFn: fetchProviderRegistrations,
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ambulance provider registrations ({registrationsQuery.data?.length ?? 0})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Account registrations are read from admin-protected profile records. Sample providers and drivers below are local demo entries.
        </p>
        <DemoRegistrationApprovals
          providers={store.providers}
          drivers={store.drivers}
          onReviewProvider={onReviewProvider}
          onReviewDriver={onReviewDriver}
        />
        <DataTable
          rows={registrationsQuery.data}
          columns={REGISTRATION_COLUMNS}
          rowKey={(registration) => registration.userId}
          loading={registrationsQuery.isPending}
          error={registrationsQuery.error}
          empty="No provider registrations yet."
        />
      </CardContent>
    </Card>
  );
}
