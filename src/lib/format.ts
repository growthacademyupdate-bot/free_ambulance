import { format } from "date-fns";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

export type Role = Database["public"]["Enums"]["app_role"];
export type BookingStatus = Database["public"]["Enums"]["booking_status"];
export type Category = Database["public"]["Enums"]["ambulance_category"];
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

const inrFmt = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
export const inr = (n: number | null | undefined) => inrFmt.format(n ?? 0);
export const fmtDate = (d: string | null | undefined) => (d ? format(new Date(d), "d MMM yyyy") : "—");
export const fmtDateTime = (d: string | null | undefined) =>
  d ? format(new Date(d), "d MMM yyyy, h:mm a") : "—";

export const ROLE_LABEL: Record<Role, string> = {
  super_admin: "Super Admin",
  hospital: "Hospital Partner",
  provider: "Ambulance Provider",
  driver: "Ambulance Driver",
  patient: "Patient",
  referral: "Referral Partner",
};

export const CATEGORIES: Category[] = ["basic", "bls", "als", "icu", "neonatal", "cardiac"];
export const CATEGORY_LABEL: Record<Category, string> = {
  basic: "Basic",
  bls: "BLS",
  als: "ALS",
  icu: "ICU",
  neonatal: "Neonatal",
  cardiac: "Cardiac",
};
export function isCategory(v: string): v is Category {
  return CATEGORIES.some((c) => c === v);
}

export const BOOKING_STEPS: BookingStatus[] = [
  "requested",
  "driver_assigned",
  "driver_reached",
  "patient_picked_up",
  "reached_hospital",
  "completed",
];
export const ACTIVE_STATUSES: BookingStatus[] = [
  "requested",
  "driver_assigned",
  "driver_reached",
  "patient_picked_up",
  "reached_hospital",
];
export const STATUS_LABEL: Record<string, string> = {
  requested: "Booking Requested",
  driver_assigned: "Driver Assigned",
  driver_reached: "Driver Reached",
  patient_picked_up: "Patient Picked Up",
  reached_hospital: "Reached Hospital",
  completed: "Booking Completed",
  cancelled: "Cancelled",
  pending_payment: "Payment Pending",
  pending_approval: "Pending Approval",
  approved: "Approved",
  rejected: "Rejected",
  suspended: "Suspended",
  pending: "Pending",
  verified: "Verified",
  unpaid: "Unpaid",
  partial: "Part Paid",
  paid: "Paid",
  refunded: "Refunded",
  partially_refunded: "Part Refunded",
  failed: "Failed",
  processed: "Processed",
  active: "Active",
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
  not_applicable: "—",
  accepted: "Accepted",
  credit: "Credit",
  debit: "Debit",
};
export const labelOf = (s: string | null | undefined) =>
  s ? (STATUS_LABEL[s] ?? s.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase())) : "—";

export function nextStatus(s: BookingStatus): BookingStatus | null {
  const i = BOOKING_STEPS.indexOf(s);
  if (i < 1) return null;
  return BOOKING_STEPS[i + 1] ?? null;
}

const num = z.coerce.number().catch(0);
export const fareSchema = z.object({
  distance_km: num,
  base_fare: num,
  per_km_fare: num,
  distance_charge: num,
  minimum_fare_adjustment: num,
  waiting_minutes: num,
  waiting_charge: num,
  night_charge: num,
  emergency_charge: num,
  services: z.array(z.object({ name: z.string(), price: num })).catch([]),
  services_total: num,
  gross: num,
  discount: num,
  promo_code: z.string().nullable().catch(null),
  promo_valid: z.boolean().catch(false),
  promo_message: z.string().nullable().catch(null),
  total: num,
});
export type Fare = z.infer<typeof fareSchema>;
export function parseFare(json: unknown): Fare | null {
  const r = fareSchema.safeParse(json);
  return r.success ? r.data : null;
}

function esc(v: unknown) {
  const s =
    typeof v === "string"
      ? v
      : typeof v === "number" || typeof v === "boolean"
        ? String(v)
        : v == null
          ? ""
          : JSON.stringify(v);
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

export function toCsv(rows: Array<Record<string, unknown>>): string {
  const first = rows[0];
  if (!first) return "";
  const cols = Object.keys(first);
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}
export function downloadCsv(name: string, rows: Array<Record<string, unknown>>) {
  const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
