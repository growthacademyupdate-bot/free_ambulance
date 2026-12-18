import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  CircleHelp,
  FileText,
  Settings,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { DataTable, PageHeader, StatCard, StatusBadge, type Column } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDemoStore } from "@/lib/demo-marketplace";
import { primaryRole, sessionQuery } from "@/lib/session";
import { fmtDate, inr } from "@/lib/format";
import { AppLink } from "@/lib/navigation";

interface DemoTransaction {
  id: string;
  title: string;
  reference: string;
  date: string;
  amount: number;
  direction: "credit" | "debit";
  status: "processed" | "pending";
}

interface DemoInvoice {
  id: string;
  date: string;
  description: string;
  recipient: string;
  amount: number;
  status: "paid" | "pending";
}

function AdminDemoPage({
  title,
  description,
  emptyMessage,
  children,
}: {
  title: string;
  description: string;
  emptyMessage: string;
  children: ReactNode;
}) {
  const { data: session } = useQuery(sessionQuery);
  const isAdmin = session?.roles.includes("super_admin") ?? false;

  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />
      {isAdmin ? (
        <>
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-amber-700" />
            <p>
              <strong>Sample data preview.</strong> These illustrative records are for the admin
              dashboard demo only and do not represent real payments, messages or support cases.
            </p>
          </div>
          {children}
        </>
      ) : (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">{emptyMessage}</CardContent>
        </Card>
      )}
    </div>
  );
}

const transactionColumns: Column<DemoTransaction>[] = [
  {
    header: "Transaction",
    cell: (row) => (
      <div>
        <p className="font-medium">{row.title}</p>
        <p className="text-xs text-muted-foreground">{row.id} · {row.reference}</p>
      </div>
    ),
  },
  { header: "Date", cell: (row) => fmtDate(row.date) },
  {
    header: "Amount",
    cell: (row) => (
      <span className={row.direction === "credit" ? "font-semibold text-success" : "font-semibold"}>
        {row.direction === "credit" ? "+" : "−"}{inr(row.amount)}
      </span>
    ),
  },
  { header: "Status", cell: (row) => <StatusBadge status={row.status} /> },
];

const paymentColumns: Column<ReturnType<typeof useDemoStore>[0]["payments"][number]>[] = [
  {
    header: "Payment",
    cell: (payment) => (
      <div>
        <p className="font-medium">{payment.transactionType === "hospital_registration" ? "Hospital registration" : "Ambulance booking"}</p>
        <p className="text-xs text-muted-foreground">{payment.id} · {payment.gatewayReference}</p>
      </div>
    ),
  },
  { header: "Reference", cell: (payment) => payment.bookingId ?? payment.referenceId },
  { header: "Amount", cell: (payment) => inr(payment.amount) },
  {
    header: "Reconciliation",
    cell: (payment) => <StatusBadge status={payment.reconciled ? "reconciled" : "unreconciled"} />,
  },
  { header: "Status", cell: (payment) => <StatusBadge status={payment.status} /> },
];

export function AdminWalletPage() {
  const [store] = useDemoStore();
  const { data: session } = useQuery(sessionQuery);
  const role = primaryRole(session?.roles ?? []);
  const ownerId = role === "hospital" ? store.hospitals[0]?.id
    : role === "provider" ? store.providers[0]?.id
    : role === "driver" ? store.drivers[0]?.id
    : role === "referral" ? store.referralPartners[0]?.id
    : role === "patient" ? store.patients[0]?.id
    : "platform-demo";
  const transactions: DemoTransaction[] = store.walletTransactions
    .toSorted((left, right) => right.createdAt.localeCompare(left.createdAt))
    .map((transaction) => ({
      id: transaction.id,
      title: transaction.description,
      reference: transaction.bookingId ?? transaction.referenceId,
      date: transaction.createdAt,
      amount: transaction.amount,
      direction: transaction.type,
      status: "processed",
    }));
  const ownTransactionIds = new Set(
    store.walletTransactions.filter((transaction) => transaction.ownerId === ownerId)
      .map((transaction) => transaction.id),
  );
  const wallet = store.wallets.find((item) => item.ownerId === ownerId);
  const ownTransactions = transactions.filter((transaction) => ownTransactionIds.has(transaction.id));
  const platformBalance = store.wallets.find((item) => item.ownerType === "platform")?.balance ?? 0;
  const pendingPayments = store.payments.filter((payment) => payment.status === "pending");
  const credits = store.walletTransactions
    .filter((transaction) => transaction.type === "credit")
    .reduce((total, transaction) => total + transaction.amount, 0);

  if (role !== "super_admin") {
    return (
      <div className="space-y-6">
        <PageHeader title="Wallet" description="Your traceable demo balance, credits and booking-linked incentives." />
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
          Demo wallet activity is local sample data. No real money is held or paid out.
        </div>
        <StatCard label="Demo balance" value={inr(wallet?.balance ?? 0)} hint="Opening balance plus local activity" icon={<Wallet className="size-5 text-teal" />} />
        <Card>
          <CardHeader><CardTitle>Wallet transactions</CardTitle></CardHeader>
          <CardContent>
            <DataTable rows={ownTransactions} columns={transactionColumns} rowKey={(row) => row.id} empty="No demo wallet activity." />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <AdminDemoPage
      title="Wallet"
      description="Demo platform balance and recent settlement activity."
      emptyMessage="Wallet activity is not available for this account yet."
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Platform balance" value={inr(platformBalance)} hint="Shared local demo ledger" icon={<Wallet className="size-5 text-teal" />} />
        <StatCard label="Pending payments" value={inr(pendingPayments.reduce((total, payment) => total + payment.amount, 0))} hint={`${pendingPayments.length} demo transactions`} icon={<ArrowDownLeft className="size-5 text-teal" />} />
        <StatCard label="Wallet credits" value={inr(credits)} hint="Traceable sample ledger entries" icon={<ArrowUpRight className="size-5 text-teal" />} />
      </div>
      <Card>
        <CardHeader><CardTitle>Recent transactions</CardTitle></CardHeader>
        <CardContent>
          <DataTable
            rows={transactions}
            columns={transactionColumns}
            rowKey={(row) => row.id}
            empty="No demo wallet activity"
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Simulated Razorpay payments ({store.payments.length})</CardTitle></CardHeader>
        <CardContent>
          <DataTable rows={store.payments} columns={paymentColumns} rowKey={(payment) => payment.id} empty="No demo payments recorded." />
          <p className="mt-3 text-xs text-muted-foreground">All gateway references are test/demo identifiers. No live Razorpay transaction has been made.</p>
        </CardContent>
      </Card>
    </AdminDemoPage>
  );
}

const notifications = [
  { id: "n-1", title: "New ambulance booking request", body: "A BLS request from Madhapur is waiting for admin review.", time: "Today · 10:42 AM", kind: "Booking", unread: true },
  { id: "n-2", title: "Hospital partner verified", body: "GreenLife Heart & Trauma Centre completed demo verification.", time: "Today · 9:15 AM", kind: "Partner", unread: true },
  { id: "n-3", title: "Settlement ready for review", body: "A sample provider settlement of ₹6,200 is ready.", time: "Yesterday · 4:30 PM", kind: "Finance", unread: true },
  { id: "n-4", title: "Fleet availability updated", body: "Three demo ambulances are marked unavailable.", time: "Yesterday · 1:05 PM", kind: "Fleet", unread: false },
  { id: "n-5", title: "Weekly operations summary", body: "The sample fleet completed 24 trips this week.", time: "15 Dec · 8:00 AM", kind: "Report", unread: false },
];

export function AdminNotificationsPage() {
  return (
    <AdminDemoPage
      title="Notifications"
      description="Recent platform events and admin alerts."
      emptyMessage="There are no notifications for this account."
    >
      <div className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
        <Bell className="size-4 text-teal" /> 3 unread demo notifications
      </div>
      <div className="space-y-3">
        {notifications.map((notification) => (
          <Card key={notification.id}>
            <CardContent className="flex items-start gap-4 p-5">
              <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-teal">
                <Bell className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold">{notification.title}</h2>
                  {notification.unread ? <span className="size-2 rounded-full bg-primary" aria-label="Unread" /> : null}
                  <Badge variant="outline">{notification.kind}</Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{notification.body}</p>
                <p className="mt-2 text-xs text-muted-foreground">{notification.time}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </AdminDemoPage>
  );
}

export function AdminAccountPage() {
  return (
    <AdminDemoPage
      title="Account"
      description="Administrator profile and platform preferences."
      emptyMessage="Account preferences are not available for this account yet."
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Settings className="size-5 text-teal" />Profile</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div><p className="text-xs uppercase text-muted-foreground">Display name</p><p className="mt-1 font-medium">MediConnect Demo Admin</p></div>
            <div><p className="text-xs uppercase text-muted-foreground">Account type</p><p className="mt-1 font-medium">Super Administrator</p></div>
            <div><p className="text-xs uppercase text-muted-foreground">Email</p><p className="mt-1 font-medium">admin.demo@example.test</p></div>
            <div><p className="text-xs uppercase text-muted-foreground">Status</p><div className="mt-1"><StatusBadge status="active" label="Active · Demo" /></div></div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck className="size-5 text-teal" />Preferences</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div><p className="text-xs uppercase text-muted-foreground">Operations region</p><p className="mt-1 font-medium">Hyderabad, Telangana</p></div>
            <div><p className="text-xs uppercase text-muted-foreground">Display currency</p><p className="mt-1 font-medium">INR · Indian Rupee</p></div>
            <div><p className="text-xs uppercase text-muted-foreground">Booking alerts</p><p className="mt-1 font-medium">Enabled · Demo setting</p></div>
            <p className="text-xs text-muted-foreground">These sample preferences are not saved to an account.</p>
          </CardContent>
        </Card>
      </div>
    </AdminDemoPage>
  );
}

const supportCases = [
  { id: "MC-2048", subject: "Provider payout clarification", category: "Payments", status: "open", priority: "High", updated: "Today · 10:05 AM" },
  { id: "MC-2045", subject: "Hospital listing update", category: "Partner account", status: "in_progress", priority: "Normal", updated: "Yesterday · 3:20 PM" },
  { id: "MC-2039", subject: "Booking fare review", category: "Booking", status: "resolved", priority: "Normal", updated: "14 Dec · 11:10 AM" },
];

export function AdminSupportPage() {
  return (
    <AdminDemoPage
      title="Support"
      description="Sample support cases from across the MediConnect platform."
      emptyMessage="Support cases are not available for this account yet."
    >
      <div className="mb-4 flex justify-end">
        <Button asChild variant="outline"><AppLink to="/contact">Contact support</AppLink></Button>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {supportCases.map((ticket) => (
          <Card key={ticket.id}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{ticket.subject}</CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">{ticket.id} · {ticket.category}</p>
                </div>
                <CircleHelp className="size-5 shrink-0 text-teal" />
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <StatusBadge status={ticket.status} />
                <Badge variant="outline">{ticket.priority} priority</Badge>
              </div>
              <p className="text-xs text-muted-foreground">Updated {ticket.updated}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </AdminDemoPage>
  );
}

const invoices: DemoInvoice[] = [
  { id: "INV-DEMO-1042", date: "2026-12-17", description: "Ambulance booking · BLS", recipient: "Demo patient · BK-8042", amount: 1450, status: "paid" },
  { id: "INV-DEMO-1041", date: "2026-12-16", description: "Ambulance booking · ALS", recipient: "Demo patient · BK-8037", amount: 2100, status: "paid" },
  { id: "INV-DEMO-1040", date: "2026-12-15", description: "Hospital registration", recipient: "GreenLife Heart Centre", amount: 5000, status: "paid" },
  { id: "INV-DEMO-1039", date: "2026-12-14", description: "Ambulance booking · ICU", recipient: "Demo patient · BK-8029", amount: 3400, status: "pending" },
];

const invoiceColumns: Column<DemoInvoice>[] = [
  {
    header: "Invoice",
    cell: (row) => (
      <div>
        <p className="font-medium">{row.id}</p>
        <p className="text-xs text-muted-foreground">{row.description}</p>
      </div>
    ),
  },
  { header: "Date", cell: (row) => fmtDate(row.date) },
  { header: "Recipient", cell: (row) => row.recipient },
  { header: "Amount", cell: (row) => inr(row.amount) },
  { header: "Status", cell: (row) => <StatusBadge status={row.status} /> },
];

export function AdminInvoicesPage() {
  return (
    <AdminDemoPage
      title="Invoices"
      description="Sample invoices for completed bookings and partner fees."
      emptyMessage="There are no invoices for this account yet."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Invoices this month" value="4" hint="Demo records" icon={<FileText className="size-5 text-teal" />} />
        <StatCard label="Total invoice value" value={inr(11950)} hint="Illustrative only" icon={<ArrowUpRight className="size-5 text-teal" />} />
      </div>
      <Card>
        <CardHeader><CardTitle>Recent invoices</CardTitle></CardHeader>
        <CardContent>
          <DataTable
            rows={invoices}
            columns={invoiceColumns}
            rowKey={(row) => row.id}
            empty="No demo invoices"
          />
        </CardContent>
      </Card>
    </AdminDemoPage>
  );
}
