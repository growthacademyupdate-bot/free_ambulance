import { useQuery } from "@tanstack/react-query";
import { Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/common";
import { ActionButton, FormDialog, SelectField } from "@/components/dash/dialogs";
import type { Booking } from "@/components/dash/BookingDetails";
import { supabase } from "@/integrations/supabase/client";
import { field, numField, unwrap } from "@/lib/db";
import { inr, labelOf, nextStatus } from "@/lib/format";

export type BookingScope = "patient" | "driver" | "provider" | "hospital" | "admin";

function mapsUrl(address: string, lat: number | null, lng: number | null) {
  const dest = lat != null && lng != null ? `${lat},${lng}` : address;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}`;
}

function CancelDialog({ booking, label }: { booking: Booking; label: string }) {
  return (
    <FormDialog
      trigger={label}
      title={`${label} booking ${booking.booking_number}`}
      submitLabel={label}
      success="Booking cancelled"
      variant="outline"
      onSubmit={async (f) =>
        unwrap(await supabase.rpc("cancel_booking", { p_booking: booking.id, p_reason: field(f, "reason") }))
      }
    >
      <Field label="Reason" name="reason" required textarea maxLength={500} />
    </FormDialog>
  );
}

function CashButton({ booking }: { booking: Booking }) {
  const due = (booking.final_fare ?? 0) - booking.amount_paid;
  if (booking.status !== "completed" || due <= 0) return null;
  return (
    <ActionButton
      variant="default"
      success="Cash payment recorded"
      confirm={`Confirm that ${inr(due)} was received in cash?`}
      onAction={async () => unwrap(await supabase.rpc("record_cash_payment", { p_booking: booking.id }))}
    >
      Record {inr(due)} cash received
    </ActionButton>
  );
}

function AssignDriverDialog({ booking }: { booking: Booking }) {
  const drivers = useQuery({
    queryKey: ["provider-drivers-verified", booking.provider_id],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("drivers")
          .select("id, full_name")
          .eq("provider_id", booking.provider_id)
          .eq("status", "verified")
          .order("full_name"),
      ),
  });
  return (
    <FormDialog
      trigger="Assign a driver"
      title="Assign a driver"
      description="The driver you choose takes this trip."
      submitLabel="Assign"
      success="Driver assigned"
      variant="default"
      onSubmit={async (f) =>
        unwrap(await supabase.rpc("accept_booking", { p_booking: booking.id, p_driver: field(f, "driver") }))
      }
    >
      <SelectField
        label="Driver"
        name="driver"
        required
        placeholder="Choose a verified driver"
        options={(drivers.data ?? []).map((d) => ({ value: d.id, label: d.full_name }))}
      />
    </FormDialog>
  );
}

function ReviewDialog({ booking }: { booking: Booking }) {
  const review = useQuery({
    queryKey: ["review", booking.id],
    queryFn: async () =>
      unwrap(await supabase.from("reviews").select("id").eq("booking_id", booking.id).maybeSingle()),
  });
  if (review.isLoading || review.data) return null;
  return (
    <FormDialog
      trigger="Rate this trip"
      title="Rate this trip"
      submitLabel="Submit review"
      success="Thank you for your review"
      onSubmit={async (f) =>
        unwrap(
          await supabase.rpc("submit_review", {
            p_booking: booking.id,
            p_rating: numField(f, "rating") ?? 5,
            p_comment: field(f, "comment"),
          }),
        )
      }
    >
      <SelectField
        label="Rating"
        name="rating"
        required
        defaultValue="5"
        options={[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} star${n > 1 ? "s" : ""}` }))}
      />
      <Field label="Comment" name="comment" textarea maxLength={1000} />
    </FormDialog>
  );
}

function DriverActions({ booking }: { booking: Booking }) {
  const next = nextStatus(booking.status);
  const beforePickup = booking.status === "driver_assigned" || booking.status === "requested";
  return (
    <>
      {booking.status === "requested" ? (
        <>
          <ActionButton
            variant="default"
            success="Booking accepted"
            onAction={async () => unwrap(await supabase.rpc("accept_booking", { p_booking: booking.id }))}
          >
            Accept
          </ActionButton>
          <CancelDialog booking={booking} label="Decline" />
        </>
      ) : null}
      {next && next !== "completed" ? (
        <ActionButton
          variant="default"
          success={`Marked: ${labelOf(next)}`}
          onAction={async () =>
            unwrap(await supabase.rpc("update_booking_status", { p_booking: booking.id, p_status: next }))
          }
        >
          Mark: {labelOf(next)}
        </ActionButton>
      ) : null}
      {next === "completed" ? (
        <FormDialog
          trigger="Complete trip"
          title="Complete this trip"
          description="The final fare is calculated from the distance travelled and the waiting time."
          submitLabel="Complete trip"
          success="Trip completed"
          variant="default"
          onSubmit={async (f) =>
            unwrap(
              await supabase.rpc("update_booking_status", {
                p_booking: booking.id,
                p_status: "completed",
                p_actual_km: numField(f, "km") ?? booking.distance_km,
                p_waiting_min: numField(f, "waiting") ?? 0,
              }),
            )
          }
        >
          <Field label="Distance travelled (km)" name="km" type="number" required min={0.1} max={2000} step="0.1" defaultValue={booking.distance_km} />
          <Field label="Waiting time (minutes)" name="waiting" type="number" min={0} max={1440} step="1" defaultValue={0} />
        </FormDialog>
      ) : null}
      {booking.status !== "completed" && booking.status !== "cancelled" ? (
        <Button asChild size="sm" variant="outline">
          <a
            href={
              beforePickup
                ? mapsUrl(booking.pickup_address, booking.pickup_lat, booking.pickup_lng)
                : mapsUrl(booking.destination_address, booking.dest_lat, booking.dest_lng)
            }
            target="_blank"
            rel="noreferrer"
          >
            <Navigation className="size-4" /> Navigate to {beforePickup ? "pickup" : "destination"}
          </a>
        </Button>
      ) : null}
      {booking.status === "driver_assigned" || booking.status === "driver_reached" ? (
        <CancelDialog booking={booking} label="Cancel" />
      ) : null}
      <CashButton booking={booking} />
    </>
  );
}

/** The actions each kind of user can take on a booking. Every action is checked again by the backend. */
export function BookingActions({ booking, scope }: { booking: Booking; scope: BookingScope }) {
  const open = booking.status !== "completed" && booking.status !== "cancelled";
  const earlyStage =
    booking.status === "requested" || booking.status === "driver_assigned" || booking.status === "driver_reached";

  switch (scope) {
    case "driver":
      return <DriverActions booking={booking} />;
    case "patient":
      return (
        <>
          {earlyStage ? <CancelDialog booking={booking} label="Cancel" /> : null}
          {booking.status === "completed" ? (
            <ReviewDialog booking={booking} />
          ) : null}
        </>
      );
    case "provider":
      return (
        <>
          {booking.status === "requested" ? <AssignDriverDialog booking={booking} /> : null}
          {earlyStage ? <CancelDialog booking={booking} label={booking.status === "requested" ? "Decline" : "Cancel"} /> : null}
          <CashButton booking={booking} />
        </>
      );
    case "hospital":
      return booking.hospital_response === "pending" && open ? (
        <>
          <ActionButton
            variant="default"
            success="Patient accepted"
            onAction={async () =>
              unwrap(await supabase.rpc("hospital_respond_booking", { p_booking: booking.id, p_accept: true }))
            }
          >
            Accept patient
          </ActionButton>
          <ActionButton
            confirm="Tell the patient that the hospital cannot admit them?"
            success="Request declined"
            onAction={async () =>
              unwrap(await supabase.rpc("hospital_respond_booking", { p_booking: booking.id, p_accept: false }))
            }
          >
            Decline
          </ActionButton>
        </>
      ) : null;
    case "admin":
      return (
        <>
          {open ? <CancelDialog booking={booking} label="Cancel" /> : null}
          <CashButton booking={booking} />
        </>
      );
    default:
      return null;
  }
}
