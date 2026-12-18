import { useState, type FormEvent } from "react";
import { StatusBadge } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { DemoStore } from "@/lib/demo-platform";

export function DriverAssignment({
  bookingId,
  drivers,
  onAssign,
}: {
  bookingId: string;
  drivers: DemoStore["drivers"];
  onAssign: (bookingId: string, driverId: string) => void;
}) {
  const [driverId, setDriverId] = useState(drivers[0]?.id ?? "");
  if (!drivers.length) {
    return <p className="text-xs text-muted-foreground">No verified drivers available</p>;
  }
  return (
    <div className="flex items-center gap-2">
      <select
        aria-label={`Assign driver to ${bookingId}`}
        value={driverId}
        onChange={(event) => setDriverId(event.target.value)}
        className="h-9 rounded-md border border-input bg-background px-2 text-sm"
      >
        {drivers.map((driver) => <option key={driver.id} value={driver.id}>{driver.fullName}</option>)}
      </select>
      <Button type="button" size="sm" onClick={() => onAssign(bookingId, driverId)}>Assign driver</Button>
    </div>
  );
}

export function CommissionSettings({
  percentages,
  onSave,
}: {
  percentages: DemoStore["settings"]["commissionPercentages"];
  onSave: (percentages: DemoStore["settings"]["commissionPercentages"]) => void;
}) {
  const [message, setMessage] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const keys: Array<keyof DemoStore["settings"]["commissionPercentages"]> = [
      "platform", "provider", "driver", "hospital", "referral",
    ];
    const values = keys.map((key) => Number(form.get(key)));
    if (values.some((value) => !Number.isFinite(value) || value < 0 || value > 100)
      || Math.abs(values.reduce((total, value) => total + value, 0) - 100) >= 1e-8) {
      setMessage("Enter percentages from 0 to 100 that total exactly 100%.");
      return;
    }
    const [platform, provider, driver, hospital, referral] = values;
    if (platform === undefined || provider === undefined || driver === undefined
      || hospital === undefined || referral === undefined) {
      setMessage("Enter a value for every commission category.");
      return;
    }
    onSave({ platform, provider, driver, hospital, referral });
    setMessage("Commission settings saved for future demo settlements.");
  }

  return (
    <Card>
      <CardHeader><CardTitle>Commission configuration</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {Object.entries(percentages).map(([key, value]) => (
            <label key={key} className="space-y-1 text-sm capitalize">
              {key} (%)
              <Input name={key} type="number" min="0" max="100" step="0.1" defaultValue={value} required />
            </label>
          ))}
          <div className="flex items-end">
            <Button type="submit" className="w-full">Save split</Button>
          </div>
          {message ? <p role="status" className="text-sm text-muted-foreground sm:col-span-2 lg:col-span-5">{message}</p> : null}
          <p className="text-xs text-muted-foreground sm:col-span-2 lg:col-span-5">Splits must total 100%. Commissions are created only after an eligible paid booking is completed.</p>
        </form>
      </CardContent>
    </Card>
  );
}

export function DemoRegistrationApprovals({
  providers,
  drivers,
  onReviewProvider,
  onReviewDriver,
}: {
  providers: DemoStore["providers"];
  drivers: DemoStore["drivers"];
  onReviewProvider: (id: string, decision: "approved" | "rejected") => void;
  onReviewDriver: (id: string, decision: "verified" | "rejected") => void;
}) {
  const pendingProviders = providers.filter((provider) => provider.status === "pending_approval");
  const pendingDrivers = drivers.filter((driver) => driver.status === "pending");
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>Demo provider approvals ({pendingProviders.length} pending)</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {pendingProviders.map((provider) => (
            <div key={provider.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
              <div>
                <p className="font-semibold">{provider.name}</p>
                <p className="text-sm text-muted-foreground">{provider.contactPerson} · {provider.city}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={provider.status} />
                <Button type="button" size="sm" onClick={() => onReviewProvider(provider.id, "approved")}>Approve</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => onReviewProvider(provider.id, "rejected")}>Reject</Button>
              </div>
            </div>
          ))}
          {!pendingProviders.length ? <p className="text-sm text-muted-foreground">No pending demo providers.</p> : null}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Demo driver approvals ({pendingDrivers.length} pending)</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {pendingDrivers.map((driver) => (
            <div key={driver.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
              <div>
                <p className="font-semibold">{driver.fullName}</p>
                <p className="text-sm text-muted-foreground">{driver.licenseNumber} · {driver.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={driver.status} />
                <Button type="button" size="sm" onClick={() => onReviewDriver(driver.id, "verified")}>Verify</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => onReviewDriver(driver.id, "rejected")}>Reject</Button>
              </div>
            </div>
          ))}
          {!pendingDrivers.length ? <p className="text-sm text-muted-foreground">No pending demo drivers.</p> : null}
        </CardContent>
      </Card>
    </div>
  );
}
