import { useQuery } from "@tanstack/react-query";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable, StatCard } from "@/components/common";
import { supabase } from "@/integrations/supabase/client";
import { unwrap } from "@/lib/db";
import { ROLE_LABEL, fmtDate, inr } from "@/lib/format";

const n = z.coerce.number().catch(0);
const summarySchema = z.object({
  referred_users: n,
  bookings: n,
  completed_bookings: n,
  paid_commission: n,
  pending_commission: n,
});

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied");
  } catch {
    toast.error("Could not copy. Select the text and copy it yourself.");
  }
}

/** Referral code, link, sign-ups and commissions of the signed-in referral partner or hospital. */
export function ReferralPanel({ code, userId }: { code: string; userId: string }) {
  const link = `${window.location.origin}/register?ref=${code}`;
  const summary = useQuery({
    queryKey: ["referral-summary", userId],
    queryFn: async () => summarySchema.parse(unwrap(await supabase.rpc("referral_summary"))),
  });
  const records = useQuery({
    queryKey: ["referral-records", userId],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("referral_records")
          .select("*")
          .eq("referrer_user_id", userId)
          .order("created_at", { ascending: false })
          .limit(200),
      ),
  });
  const commissions = useQuery({
    queryKey: ["referral-commissions", userId],
    queryFn: async () =>
      unwrap(
        await supabase
          .from("commissions")
          .select("id, amount, percentage, status, created_at, bookings(booking_number)")
          .eq("beneficiary_id", userId)
          .eq("beneficiary_type", "referral")
          .order("created_at", { ascending: false })
          .limit(200),
      ),
  });
  const s = summary.data;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Your referral code and link</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <code className="rounded-lg bg-accent px-3 py-2 font-display text-lg font-bold text-accent-foreground">{code}</code>
            <Button size="sm" variant="outline" onClick={() => void copy(code)}>
              <Copy className="size-4" /> Copy code
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <code className="min-w-0 break-all rounded-lg bg-muted px-3 py-2 text-sm">{link}</code>
            <Button size="sm" variant="outline" onClick={() => void copy(link)}>
              <Copy className="size-4" /> Copy link
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            People who register with your code are linked to you. You earn a commission on each of their
            ambulance bookings once it is completed and paid.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Referred sign-ups" value={s?.referred_users ?? "—"} />
        <StatCard label="Completed bookings" value={s?.completed_bookings ?? "—"} hint={`${s?.bookings ?? 0} bookings in total`} />
        <StatCard label="Commission paid" value={inr(s?.paid_commission)} />
        <StatCard label="Commission pending" value={inr(s?.pending_commission)} hint="On bookings not yet completed and paid" />
      </div>

      <div>
        <h2 className="mb-3 text-lg font-bold">Referred sign-ups</h2>
        <DataTable
          rows={records.data}
          rowKey={(r) => r.id}
          empty="Nobody has registered with your code yet"
          emptyHint="Share your link to start earning."
          columns={[
            { header: "Name", cell: (r) => r.referred_name || "—" },
            { header: "Registered as", cell: (r) => ROLE_LABEL[r.referred_role] },
            { header: "Date", cell: (r) => fmtDate(r.created_at) },
          ]}
        />
      </div>

      <div>
        <h2 className="mb-3 text-lg font-bold">Commission history</h2>
        <DataTable
          rows={commissions.data}
          rowKey={(c) => c.id}
          empty="No commissions yet"
          columns={[
            { header: "Booking", cell: (c) => c.bookings?.booking_number ?? "—" },
            { header: "Share", cell: (c) => `${c.percentage}%` },
            { header: "Amount", cell: (c) => inr(c.amount) },
            { header: "Date", cell: (c) => fmtDate(c.created_at) },
          ]}
        />
      </div>
    </div>
  );
}
