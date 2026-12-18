import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export function unwrap<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export const errorText = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong. Please try again.";

/** A write: shows the result as a toast and refreshes every list on screen. */
export function useAction<V = void>(
  fn: (v: V) => Promise<unknown>,
  opts: { success?: string; onDone?: () => void } = {},
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async () => {
      if (opts.success) toast.success(opts.success);
      await qc.invalidateQueries();
      opts.onDone?.();
    },
    onError: (e) => toast.error(errorText(e)),
  });
}

export const field = (form: FormData, name: string) => {
  const v = form.get(name);
  return typeof v === "string" ? v.trim() : "";
};
/** A form value exactly as typed, for passwords. */
export const rawField = (form: FormData, name: string) => {
  const v = form.get(name);
  return typeof v === "string" ? v : "";
};
export const listField = (form: FormData, name: string) =>
  field(form, name)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
export const numField = (form: FormData, name: string) => {
  const v = field(form, name);
  return v === "" ? null : Number(v);
};
