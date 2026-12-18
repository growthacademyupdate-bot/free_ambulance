import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { labelOf } from "@/lib/format";
import { cn } from "@/lib/utils";

const TONE: Record<string, string> = {
  good: "bg-success/12 text-success border-success/25",
  warn: "bg-warning/25 text-warning-foreground border-warning/40",
  bad: "bg-destructive/10 text-destructive border-destructive/25",
  info: "bg-primary/10 text-primary border-primary/20",
  mute: "bg-muted text-muted-foreground border-border",
};
const STATUS_TONE: Record<string, keyof typeof TONE> = {
  approved: "good",
  verified: "good",
  completed: "good",
  paid: "good",
  processed: "good",
  active: "good",
  resolved: "good",
  accepted: "good",
  credit: "good",
  pending_payment: "warn",
  pending_approval: "warn",
  pending: "warn",
  requested: "warn",
  partial: "warn",
  open: "warn",
  unpaid: "warn",
  rejected: "bad",
  suspended: "bad",
  cancelled: "bad",
  failed: "bad",
  debit: "bad",
  refunded: "mute",
  partially_refunded: "mute",
  not_applicable: "mute",
};

export function StatusBadge({ status, label }: { status: string | null | undefined; label?: string }) {
  const tone = STATUS_TONE[status ?? ""] ?? "info";
  return (
    <Badge variant="outline" className={cn("whitespace-nowrap font-medium", TONE[tone])}>
      {label ?? labelOf(status)}
    </Badge>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
}) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="mt-1 truncate font-display text-2xl font-bold text-foreground">{value}</p>
          {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
        </div>
        {icon ? (
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            {icon}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" /> {label}
    </div>
  );
}

export function Empty({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed bg-card px-6 py-10 text-center">
      <p className="font-medium text-foreground">{title}</p>
      {hint ? <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{hint}</p> : null}
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  loading,
  error,
  empty,
  emptyHint,
}: {
  rows: T[] | null | undefined;
  columns: Column<T>[];
  rowKey: (row: T) => string;
  loading?: boolean;
  error?: unknown;
  empty: string;
  emptyHint?: string;
}) {
  if (error) {
    return (
      <Empty
        title="This list could not be loaded"
        hint={error instanceof Error ? error.message : "Please refresh the page."}
      />
    );
  }
  if (loading || !rows) return <Loading />;
  if (rows.length === 0) return emptyHint ? <Empty title={empty} hint={emptyHint} /> : <Empty title={empty} />;
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((c) => (
              <TableHead key={c.header} className={cn("whitespace-nowrap", c.className)}>
                {c.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={rowKey(r)}>
              {columns.map((c) => (
                <TableCell key={c.header} className={cn("align-top", c.className)}>
                  {c.cell(r)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function Field({
  label,
  name,
  type = "text",
  required = false,
  defaultValue,
  placeholder,
  hint,
  textarea = false,
  className,
  ...rest
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  defaultValue?: string | number | null;
  placeholder?: string;
  hint?: string;
  textarea?: boolean;
  className?: string;
  min?: number;
  max?: number;
  step?: string;
  minLength?: number;
  maxLength?: number;
  autoComplete?: string;
  pattern?: string;
}) {
  const id = `f-${name}`;
  const dv = defaultValue == null ? "" : String(defaultValue);
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id}>
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </Label>
      {textarea ? (
        <Textarea
          id={id}
          name={name}
          required={required}
          defaultValue={dv}
          {...(placeholder ? { placeholder } : {})}
          {...(rest.maxLength ? { maxLength: rest.maxLength } : {})}
          rows={3}
        />
      ) : (
        <Input
          id={id}
          name={name}
          type={type}
          required={required}
          defaultValue={dv}
          {...(placeholder ? { placeholder } : {})}
          {...rest}
        />
      )}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)] gap-3 py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 break-words text-foreground">{children}</span>
    </div>
  );
}
