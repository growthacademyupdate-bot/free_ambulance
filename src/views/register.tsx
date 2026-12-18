import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Ambulance, Gift, Hospital, IdCard, Loader2, MailCheck, UserRound, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/common";
import { SiteLayout } from "@/components/site/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { field, rawField } from "@/lib/db";
import { AppLink, useAppNavigate, useAppSearchParams } from "@/lib/navigation";
import { homeFor, sessionQuery } from "@/lib/session";
import { cn } from "@/lib/utils";

type SignupRole = "patient" | "hospital" | "provider" | "driver" | "referral";
const ROLES: Array<{ id: SignupRole; label: string; hint: string; icon: LucideIcon }> = [
  { id: "patient", label: "Patient", hint: "Find hospitals and book ambulances", icon: UserRound },
  { id: "hospital", label: "Hospital", hint: "List your hospital and receive patients", icon: Hospital },
  { id: "provider", label: "Ambulance owner", hint: "Register vehicles and drivers", icon: Ambulance },
  { id: "driver", label: "Driver", hint: "Accept trips and track earnings", icon: IdCard },
  { id: "referral", label: "Referral partner", hint: "Earn on bookings you refer", icon: Gift },
];
const isSignupRole = (v: string | undefined): v is SignupRole => ROLES.some((r) => r.id === v);

const signupSchema = z.object({
  full_name: z.string().min(2, "Enter your full name").max(120),
  phone: z.string().regex(/^[0-9+ -]{7,15}$/, "Enter a valid phone number"),
  email: z.string().email("Enter a valid email address").max(255),
  password: z.string().min(8, "Use at least 8 characters").max(72),
});

export function RegisterPage() {
  const search = useAppSearchParams();
  const navigate = useAppNavigate();
  const queryClient = useQueryClient();
  const searchRole = search.get("role") ?? undefined;
  const [role, setRole] = useState<SignupRole>(isSignupRole(searchRole) ? searchRole : "patient");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    if (isSignupRole(searchRole)) setRole(searchRole);
  }, [searchRole]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const parsed = signupSchema.safeParse({
      full_name: field(form, "full_name"),
      phone: field(form, "phone"),
      email: field(form, "email").toLowerCase(),
      password: rawField(form, "password"),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please check the form.");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth`,
        data: {
          role,
          full_name: parsed.data.full_name,
          phone: parsed.data.phone,
          address: field(form, "address"),
          city: field(form, "city"),
          state: field(form, "state"),
          emergency_contact_name: field(form, "emergency_contact_name"),
          emergency_contact_phone: field(form, "emergency_contact_phone"),
          organisation: field(form, "organisation"),
          referral_code: field(form, "referral_code"),
        },
      },
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (data.session) {
      const next = await queryClient.fetchQuery({ ...sessionQuery, staleTime: 0 });
      navigate({ to: next ? homeFor(next.roles) : "/" });
      return;
    }
    setSentTo(parsed.data.email);
  }

  if (sentTo) {
    return (
      <SiteLayout>
        <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
          <Card className="text-center shadow-soft">
            <CardContent className="space-y-4 p-8">
              <MailCheck className="mx-auto size-10 text-teal" />
              <h1 className="text-2xl font-bold">Check your email</h1>
              <p className="text-sm text-muted-foreground">
                We sent a confirmation link to <span className="font-medium text-foreground">{sentTo}</span>.
                Open it to activate your account, then log in.
              </p>
              <Button asChild>
                <AppLink to="/auth">Go to login</AppLink>
              </Button>
            </CardContent>
          </Card>
        </div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="text-2xl">Create your MediConnect account</CardTitle>
            <CardDescription>Choose how you will use MediConnect, then fill in your details.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5" role="radiogroup" aria-label="Account type">
              {ROLES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={role === r.id}
                  onClick={() => setRole(r.id)}
                  className={cn(
                    "rounded-xl border p-3 text-left transition-colors",
                    role === r.id ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-accent",
                  )}
                >
                  <r.icon className={cn("size-5", role === r.id ? "text-primary" : "text-muted-foreground")} />
                  <p className="mt-2 text-sm font-semibold">{r.label}</p>
                  <p className="text-xs text-muted-foreground">{r.hint}</p>
                </button>
              ))}
            </div>

            <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2">
              <Field
                label={role === "hospital" ? "Administrator name" : role === "provider" ? "Contact person" : "Full name"}
                name="full_name"
                required
                autoComplete="name"
              />
              <Field label="Phone" name="phone" type="tel" required autoComplete="tel" />
              <Field label="Email" name="email" type="email" required autoComplete="email" />
              <Field
                label="Password"
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                hint="At least 8 characters"
              />
              <Field label="Address" name="address" className="sm:col-span-2" required={role === "patient"} />
              <Field label="City" name="city" />
              <Field label="State" name="state" />
              {role === "patient" ? (
                <>
                  <Field label="Emergency contact name" name="emergency_contact_name" required />
                  <Field label="Emergency contact phone" name="emergency_contact_phone" type="tel" required />
                </>
              ) : null}
              {role === "referral" ? (
                <Field label="Organisation (optional)" name="organisation" className="sm:col-span-2" />
              ) : null}
              {role !== "referral" ? (
                <Field
                  label="Referral code (optional)"
                  name="referral_code"
                  defaultValue={search.get("ref") ?? ""}
                  className="sm:col-span-2"
                  maxLength={20}
                />
              ) : null}
              {role === "hospital" || role === "provider" || role === "driver" ? (
                <p className="rounded-lg bg-accent p-3 text-sm text-accent-foreground sm:col-span-2">
                  {role === "hospital"
                    ? "After you confirm your email and log in, you will add your hospital details and documents and pay the registration fee."
                    : role === "provider"
                      ? "Your contact and address details will be visible to the MediConnect admin team. After you confirm your email and log in, you can add your business details, ambulances, documents and drivers for verification."
                      : "After you confirm your email and log in, you will add your licence and documents for verification."}
                </p>
              ) : null}
              <div className="sm:col-span-2">
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? <Loader2 className="size-4 animate-spin" /> : null} Create account
                </Button>
                <p className="mt-3 text-center text-sm text-muted-foreground">
                  Already
                  registered?{" "}
                  <AppLink to="/auth" className="font-medium text-primary hover:underline">Login</AppLink>
                </p>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </SiteLayout>
  );
}
