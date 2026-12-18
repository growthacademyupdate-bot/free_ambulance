import { Ambulance, Check, IdCard, Users } from "lucide-react";
import { PageHeader, StatCard, StatusBadge } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DemoStore } from "@/lib/demo-platform";

export function AdminDriverManagement({
  store,
  onReview,
}: {
  store: DemoStore;
  onReview: (id: string, status: "verified" | "rejected") => void;
}) {
  const verified = store.drivers.filter((driver) => driver.status === "verified").length;
  const pending = store.drivers.filter((driver) => driver.status === "pending").length;
  const available = store.drivers.filter((driver) => driver.status === "verified" && driver.available).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Drivers"
        description="Review driver registrations, check license-document confirmation and manage demo verification."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total drivers" value={store.drivers.length} hint="Local demo and registrations" icon={<Users className="size-5 text-teal" />} />
        <StatCard label="Verified" value={verified} hint="Eligible for assignment" icon={<Check className="size-5 text-teal" />} />
        <StatCard label="Pending review" value={pending} hint="Awaiting admin verification" icon={<IdCard className="size-5 text-teal" />} />
        <StatCard label="Available" value={available} hint="Verified and ready for demo trips" icon={<Ambulance className="size-5 text-teal" />} />
      </div>
      <Card>
        <CardHeader><CardTitle>Driver directory ({store.drivers.length})</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {store.drivers.map((driver) => {
            const provider = store.providers.find((item) => item.id === driver.providerId);
            const assignedTrips = store.bookings.filter((booking) => booking.driverId === driver.id).length;
            return (
              <div key={driver.id} className="flex flex-col gap-3 rounded-lg border p-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <p className="font-semibold">{driver.fullName}</p>
                  <p className="text-sm text-muted-foreground">{driver.email} · {driver.phone}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    License: {driver.licenseNumber} · {provider?.name ?? "Provider unavailable"} · {assignedTrips} demo trips
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    License documents: {driver.documentsSubmitted ? "submitted" : "missing"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={driver.status} />
                  <StatusBadge status={driver.available ? "available" : "unavailable"} />
                  {driver.status === "pending" && driver.documentsSubmitted ? (
                    <>
                      <Button type="button" size="sm" onClick={() => onReview(driver.id, "verified")}>Verify</Button>
                      <Button type="button" size="sm" variant="outline" onClick={() => onReview(driver.id, "rejected")}>Reject</Button>
                    </>
                  ) : null}
                  {driver.status === "pending" && !driver.documentsSubmitted ? (
                    <span className="text-xs text-muted-foreground">Documents required before verification</span>
                  ) : null}
                </div>
              </div>
            );
          })}
          {!store.drivers.length ? <p className="py-6 text-sm text-muted-foreground">No drivers yet. Demo driver fixtures will appear after the local data loads.</p> : null}
        </CardContent>
      </Card>
    </div>
  );
}
