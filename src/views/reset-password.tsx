import { useEffect, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/common";
import { SiteLayout } from "@/components/site/SiteLayout";
import { updateDemoUserPassword } from "@/lib/demo-logins";
import { rawField } from "@/lib/db";
import { AppLink, useAppNavigate } from "@/lib/navigation";

export function ResetPasswordPage() {
  const navigate = useAppNavigate();
  const [ready, setReady] = useState<"checking" | "yes" | "no">("checking");
  const [resetEmail, setResetEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const email = window.sessionStorage.getItem("mediconnect-demo-reset-email");
    setResetEmail(email);
    setReady(email ? "yes" : "no");
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = rawField(form, "password");
    if (password !== rawField(form, "confirm")) {
      toast.error("The two passwords do not match.");
      return;
    }
    setBusy(true);
    if (resetEmail) {
      updateDemoUserPassword(resetEmail, password);
      window.sessionStorage.removeItem("mediconnect-demo-reset-email");
    }
    setBusy(false);
    toast.success("Your demo password has been changed.");
    navigate({ to: "/auth" });
  }

  return (
    <SiteLayout>
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle>Choose a new password</CardTitle>
            <CardDescription>Use at least 8 characters.</CardDescription>
          </CardHeader>
          <CardContent>
            {ready === "checking" ? (
              <p className="text-sm text-muted-foreground">Checking your reset link…</p>
            ) : ready === "no" ? (
              <div className="space-y-4 text-sm text-muted-foreground">
                <p>This reset link is not valid any more. Ask for a new one from the login page.</p>
                <Button asChild variant="outline">
                  <AppLink to="/auth">Back to login</AppLink>
                </Button>
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                <Field label="New password" name="password" type="password" required minLength={8} autoComplete="new-password" />
                <Field label="Confirm new password" name="confirm" type="password" required minLength={8} autoComplete="new-password" />
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? <Loader2 className="size-4 animate-spin" /> : null} Save password
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </SiteLayout>
  );
}
