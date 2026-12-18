import { useState, type FormEvent, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { errorText } from "@/lib/db";
import { cn } from "@/lib/utils";

type Variant = ButtonProps["variant"];
type Size = ButtonProps["size"];

/** A button that opens a form in a dialog, runs the save, then refreshes the lists on screen. */
export function FormDialog({
  trigger,
  title,
  description,
  submitLabel = "Save",
  success,
  onSubmit,
  children,
  variant = "outline",
  size = "sm",
  wide = false,
}: {
  trigger: ReactNode;
  title: string;
  description?: string | undefined;
  submitLabel?: string;
  success?: string | undefined;
  onSubmit: (form: FormData) => Promise<unknown>;
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  wide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    e.stopPropagation();
    setBusy(true);
    try {
      await onSubmit(new FormData(e.currentTarget));
      if (success) toast.success(success);
      await qc.invalidateQueries();
      setOpen(false);
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant={variant} size={size}>
          {trigger}
        </Button>
      </DialogTrigger>
      <DialogContent className={cn("max-h-[90vh] overflow-y-auto", wide ? "sm:max-w-2xl" : "")}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {children}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : null} {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** A button that opens read-only content in a dialog. */
export function ViewDialog({
  trigger,
  title,
  description,
  children,
  variant = "outline",
  size = "sm",
}: {
  trigger: ReactNode;
  title: string;
  description?: string | undefined;
  children: ReactNode;
  variant?: Variant;
  size?: Size;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant={variant} size={size}>
          {trigger}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

/** A button that runs one action, shows the result, then refreshes the lists on screen. */
export function ActionButton({
  onAction,
  success,
  confirm,
  children,
  variant = "outline",
  size = "sm",
  className,
  disabled = false,
}: {
  onAction: () => Promise<unknown>;
  success?: string | undefined;
  confirm?: string | undefined;
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string | undefined;
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  async function click() {
    if (confirm && !window.confirm(confirm)) return;
    setBusy(true);
    try {
      await onAction();
      if (success) toast.success(success);
      await qc.invalidateQueries();
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Button type="button" variant={variant} size={size} className={className} disabled={busy || disabled} onClick={click}>
      {busy ? <Loader2 className="size-4 animate-spin" /> : null}
      {children}
    </Button>
  );
}

const CONTROL =
  "flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

export function SelectField({
  label,
  name,
  options,
  defaultValue,
  required = false,
  placeholder,
  className,
  value,
  onChange,
}: {
  label: string;
  name: string;
  options: Array<{ value: string; label: string }>;
  defaultValue?: string | null | undefined;
  required?: boolean;
  placeholder?: string | undefined;
  className?: string | undefined;
  value?: string | undefined;
  onChange?: ((value: string) => void) | undefined;
}) {
  const id = `s-${name}`;
  const controlled = value !== undefined && onChange !== undefined;
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id}>
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </Label>
      <select
        id={id}
        name={name}
        required={required}
        className={CONTROL}
        {...(controlled
          ? { value, onChange: (e) => onChange(e.target.value) }
          : { defaultValue: defaultValue ?? "" })}
      >
        {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function CheckField({
  label,
  name,
  defaultChecked = false,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-4 accent-primary" />
      {label}
    </label>
  );
}
