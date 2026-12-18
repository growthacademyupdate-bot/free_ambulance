import { Card, CardContent } from "@/components/ui/card";
import { DataTable, StatusBadge, type Column } from "@/components/common";
import { BookingActions, type BookingScope } from "@/components/dash/BookingActions";
import { BookingDetails, BookingProgress, type Booking } from "@/components/dash/BookingDetails";
import { ViewDialog } from "@/components/dash/dialogs";
import { CATEGORY_LABEL, fmtDateTime, inr } from "@/lib/format";

const canSeePatientContact = (scope: BookingScope) => scope !== "hospital";

/** A live card for a booking that is still in progress. */
export function BookingCard({ booking, scope }: { booking: Booking; scope: BookingScope }) {
  return (
    <Card className={booking.is_emergency ? "border-destructive/40" : ""}>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-display text-lg font-bold">
              {booking.booking_number}
              {booking.is_emergency ? <span className="ml-2 text-sm font-semibold text-destructive">Emergency</span> : null}
            </p>
            <p className="text-sm text-muted-foreground">
              {CATEGORY_LABEL[booking.category]} · {booking.ambulance_model} ({booking.ambulance_registration}) ·{" "}
              {inr(booking.final_fare ?? booking.estimated_fare)}
            </p>
          </div>
          <StatusBadge status={booking.status} />
        </div>
        <BookingProgress booking={booking} />
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase text-muted-foreground">Pickup</p>
            <p>{booking.pickup_address}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-muted-foreground">Destination</p>
            <p>{booking.destination_address}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-muted-foreground">Patient</p>
            <p>
              {booking.patient_name}
              {canSeePatientContact(scope) ? (
                <>
                  {" · "}
                  <a href={`tel:${booking.patient_phone}`} className="text-primary hover:underline">
                    {booking.patient_phone}
                  </a>
                </>
              ) : null}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-muted-foreground">Driver</p>
            <p>
              {booking.driver_name ?? "Waiting for a driver to accept"}
              {booking.driver_phone ? (
                <>
                  {" · "}
                  <a href={`tel:${booking.driver_phone}`} className="text-primary hover:underline">
                    {booking.driver_phone}
                  </a>
                </>
              ) : null}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <BookingActions booking={booking} scope={scope} />
          <ViewDialog trigger="Details" title={`Booking ${booking.booking_number}`} variant="ghost">
            <BookingDetails booking={booking} showPatientContact={canSeePatientContact(scope)} />
          </ViewDialog>
        </div>
      </CardContent>
    </Card>
  );
}

export function BookingsTable({
  rows,
  scope,
  loading,
  error,
  empty = "No bookings yet",
}: {
  rows: Booking[] | null | undefined;
  scope: BookingScope;
  loading?: boolean;
  error?: unknown;
  empty?: string;
}) {
  const columns: Column<Booking>[] = [
    {
      header: "Booking",
      cell: (b) => (
        <div>
          <p className="font-medium">{b.booking_number}</p>
          <p className="text-xs text-muted-foreground">{fmtDateTime(b.created_at)}</p>
        </div>
      ),
    },
    {
      header: "Patient",
      cell: (b) => (
        <div>
          <p>{b.patient_name}</p>
          {canSeePatientContact(scope) ? <p className="text-xs text-muted-foreground">{b.patient_phone}</p> : null}
        </div>
      ),
    },
    {
      header: "Route",
      className: "min-w-56",
      cell: (b) => (
        <div className="text-xs">
          <p>{b.pickup_address}</p>
          <p className="text-muted-foreground">→ {b.destination_address}</p>
        </div>
      ),
    },
    {
      header: "Ambulance",
      cell: (b) => (
        <div className="text-xs">
          <p>
            {CATEGORY_LABEL[b.category]} · {b.ambulance_registration}
          </p>
          <p className="text-muted-foreground">{b.driver_name ?? b.provider_name}</p>
        </div>
      ),
    },
    {
      header: "Fare",
      cell: (b) => (
        <div>
          <p>{inr(b.final_fare ?? b.estimated_fare)}</p>
          <StatusBadge status={b.payment_status} />
        </div>
      ),
    },
    { header: "Status", cell: (b) => <StatusBadge status={b.status} /> },
    {
      header: "",
      cell: (b) => (
        <div className="flex flex-wrap justify-end gap-2">
          <BookingActions booking={b} scope={scope} />
          <ViewDialog trigger="View" title={`Booking ${b.booking_number}`} variant="ghost">
            <BookingDetails booking={b} showPatientContact={canSeePatientContact(scope)} />
          </ViewDialog>
        </div>
      ),
    },
  ];
  return (
    <DataTable
      rows={rows}
      columns={columns}
      rowKey={(b) => b.id}
      empty={empty}
      {...(loading !== undefined ? { loading } : {})}
      {...(error ? { error } : {})}
    />
  );
}
