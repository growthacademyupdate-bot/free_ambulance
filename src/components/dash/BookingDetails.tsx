import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { InfoRow, StatusBadge } from "@/components/common";
import { supabase } from "@/integrations/supabase/client";
import { unwrap } from "@/lib/db";
import {
  BOOKING_STEPS,
  CATEGORY_LABEL,
  fmtDateTime,
  inr,
  labelOf,
  parseFare,
  type Fare,
  type Tables,
} from "@/lib/format";
import { cn } from "@/lib/utils";

export type Booking = Tables<"bookings">;

export function BookingProgress({ booking }: { booking: Booking }) {
  if (booking.status === "cancelled") {
    return (
      <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
        Cancelled{booking.cancel_reason ? `: ${booking.cancel_reason}` : ""}
      </p>
    );
  }
  const current = BOOKING_STEPS.indexOf(booking.status);
  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6" aria-label="Booking progress">
      {BOOKING_STEPS.map((step, i) => {
        const done = i <= current;
        return (
          <li
            key={step}
            aria-current={i === current ? "step" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium",
              done ? "border-teal/40 bg-accent text-accent-foreground" : "text-muted-foreground",
              i === current ? "ring-1 ring-teal" : "",
            )}
          >
            <span
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded-full text-[10px]",
                done ? "bg-teal text-teal-foreground" : "bg-muted",
              )}
            >
              {done ? <Check className="size-3" /> : i + 1}
            </span>
            <span className="min-w-0">{labelOf(step)}</span>
          </li>
        );
      })}
    </ol>
  );
}

function FareLine({ label, value, strong = false }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-4 py-1 text-sm", strong ? "border-t pt-2 font-semibold" : "")}>
      <span className={strong ? "" : "text-muted-foreground"}>{label}</span>
      <span>{inr(value)}</span>
    </div>
  );
}

export function FareBreakdown({ fare, totalLabel = "Total" }: { fare: Fare; totalLabel?: string }) {
  return (
    <div>
      <FareLine label="Base fare" value={fare.base_fare} />
      <FareLine label={`Distance (${fare.distance_km} km × ${inr(fare.per_km_fare)})`} value={fare.distance_charge} />
      {fare.minimum_fare_adjustment > 0 ? (
        <FareLine label="Minimum fare adjustment" value={fare.minimum_fare_adjustment} />
      ) : null}
      {fare.waiting_charge > 0 ? (
        <FareLine label={`Waiting (${fare.waiting_minutes} min)`} value={fare.waiting_charge} />
      ) : null}
      {fare.night_charge > 0 ? <FareLine label="Night charge" value={fare.night_charge} /> : null}
      {fare.emergency_charge > 0 ? <FareLine label="Emergency charge" value={fare.emergency_charge} /> : null}
      {fare.services.map((s) => (
        <FareLine key={s.name} label={s.name} value={s.price} />
      ))}
      {fare.discount > 0 ? (
        <FareLine label={`Discount${fare.promo_code ? ` (${fare.promo_code})` : ""}`} value={-fare.discount} />
      ) : null}
      <FareLine label={totalLabel} value={fare.total} strong />
    </div>
  );
}

/** Full details of one booking. Contact numbers are shown only to the people on the trip and the admin. */
export function BookingDetails({ booking, showPatientContact }: { booking: Booking; showPatientContact: boolean }) {
  const fare = parseFare(booking.fare_breakdown);
  const history = useQuery({
    queryKey: ["booking-history", booking.id],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("booking_status_history")
          .select("id, status, note, created_at")
          .eq("booking_id", booking.id)
          .order("created_at"),
      ),
  });
  return (
    <div className="space-y-5">
      <BookingProgress booking={booking} />
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <h3 className="mb-1 text-sm font-semibold">Trip</h3>
          <InfoRow label="Booking">{booking.booking_number}</InfoRow>
          <InfoRow label="Requested">{fmtDateTime(booking.created_at)}</InfoRow>
          <InfoRow label="Patient">{booking.patient_name}</InfoRow>
          {showPatientContact ? (
            <InfoRow label="Patient phone">
              <a href={`tel:${booking.patient_phone}`} className="text-primary hover:underline">
                {booking.patient_phone}
              </a>
            </InfoRow>
          ) : null}
          <InfoRow label="Pickup">{booking.pickup_address}</InfoRow>
          <InfoRow label="Destination">{booking.destination_address}</InfoRow>
          <InfoRow label="Category">
            {CATEGORY_LABEL[booking.category]}
            {booking.is_emergency ? " · Emergency" : ""}
          </InfoRow>
          {booking.notes ? <InfoRow label="Notes">{booking.notes}</InfoRow> : null}
          {booking.hospital_response !== "not_applicable" ? (
            <InfoRow label="Hospital">
              <StatusBadge status={booking.hospital_response} />
            </InfoRow>
          ) : null}
          <h3 className="mb-1 mt-4 text-sm font-semibold">Ambulance</h3>
          <InfoRow label="Provider">{booking.provider_name}</InfoRow>
          <InfoRow label="Vehicle">
            {booking.ambulance_model} ({booking.ambulance_registration})
          </InfoRow>
          <InfoRow label="Driver">
            {booking.driver_name ?? "Waiting for a driver to accept"}
            {booking.driver_phone ? (
              <>
                {" · "}
                <a href={`tel:${booking.driver_phone}`} className="text-primary hover:underline">
                  {booking.driver_phone}
                </a>
              </>
            ) : null}
          </InfoRow>
        </div>
        <div>
          <h3 className="mb-1 text-sm font-semibold">
            {booking.final_fare == null ? "Estimated fare" : "Final fare"}
          </h3>
          {fare ? (
            <FareBreakdown fare={fare} />
          ) : (
            <p className="text-sm">{inr(booking.final_fare ?? booking.estimated_fare)}</p>
          )}
          <div className="mt-3 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Paid so far</span>
            <span className="flex items-center gap-2">
              {inr(booking.amount_paid)} <StatusBadge status={booking.payment_status} />
            </span>
          </div>
          <h3 className="mb-1 mt-4 text-sm font-semibold">Status history</h3>
          <ul className="space-y-1 text-sm">
            {(history.data ?? []).map((h) => (
              <li key={h.id} className="flex justify-between gap-3">
                <span>
                  {labelOf(h.status)}
                  {h.note ? <span className="text-muted-foreground"> — {h.note}</span> : null}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{fmtDateTime(h.created_at)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
