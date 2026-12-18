import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field } from "@/components/common";
import { SiteLayout } from "@/components/site/SiteLayout";
import {
  authenticateDemoLogin,
  DEMO_DASHBOARD_OPTIONS,
  getDemoLogin,
  type DemoDashboardRole,
} from "@/lib/demo-logins";
import { field, rawField } from "@/lib/db";
import { AppLink, useAppNavigate, useAppSearchParams } from "@/lib/navigation";
import { homeFor, saveDemoSession, sessionQuery } from "@/lib/session";

function isDemoDashboardRole(value: unknown): value is DemoDashboardRole {
  return typeof value === "string" && DEMO_DASHBOARD_OPTIONS.some((option) => option.role === value);
}

function fillCredentials(form: HTMLFormElement | null, username: string, password: string) {
  if (!form) return;
  const login = form.elements.namedItem("login");
  const passwordInput = form.elements.namedItem("password");
  if (login instanceof HTMLInputElement) login.value = username;
  if (passwordInput instanceof HTMLInputElement) passwordInput.value = password;
}

type DefaultAdminLogin =
  | { username: string; password: string; status: "active" | "local-unverified" }
  | null;

function ForgotPassword() {
  const navigate = useAppNavigate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const email = field(new FormData(e.currentTarget), "reset_email");
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem("mediconnect-demo-reset-email", email.trim().toLowerCase());
    }
    setBusy(false);
    toast.success("Demo mode: reset link ready. Choose your new password.");
    setOpen(false);
    navigate({ to: "/reset-password" });
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className="text-sm font-medium text-primary hover:underline">
          Forgot password?
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reset your password</DialogTitle>
          <DialogDescription>We will email you a link to choose a new password.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Email" name="reset_email" type="email" required autoComplete="email" />
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? <Loader2 className="size-4 animate-spin" /> : null} Send reset link
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AuthPage({
  loadDefaultAdmin,
}: {
  loadDefaultAdmin: () => Promise<DefaultAdminLogin>;
}) {
  const search = useAppSearchParams();
  const demoRoleValue = search.get("demoRole");
  const demoRole = isDemoDashboardRole(demoRoleValue) ? demoRoleValue : undefined;
  const navigate = useAppNavigate();
  const queryClient = useQueryClient();
  const loginForm = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const { data: session } = useQuery(sessionQuery);
  const defaultAdmin = useQuery({
    queryKey: ["default-admin-login"],
    queryFn: loadDefaultAdmin,
    staleTime: 60_000,
  });
  const selectedDemoLogin = demoRole && demoRole !== "super_admin"
    ? getDemoLogin(demoRole)
    : undefined;

  useEffect(() => {
    if (demoRole === "super_admin" && defaultAdmin.data) {
      fillCredentials(loginForm.current, defaultAdmin.data.username, defaultAdmin.data.password);
    } else if (selectedDemoLogin) {
      fillCredentials(loginForm.current, selectedDemoLogin.username, selectedDemoLogin.password);
    }
  }, [defaultAdmin.data, demoRole, selectedDemoLogin]);

  function fillAdminCredentials() {
    if (!defaultAdmin.data) return;
    fillCredentials(loginForm.current, defaultAdmin.data.username, defaultAdmin.data.password);
  }

  function fillSelectedDemoLogin() {
    if (!selectedDemoLogin) return;
    fillCredentials(loginForm.current, selectedDemoLogin.username, selectedDemoLogin.password);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const username = field(form, "login");
    const password = rawField(form, "password");
    setBusy(true);
    const demoLogin = authenticateDemoLogin(username, password);
    if (!demoLogin) {
      setBusy(false);
      toast.error("The login details are not correct.");
      return;
    }
    saveDemoSession("userId" in demoLogin && demoLogin.userId ? demoLogin.userId : demoLogin.role);
    const demoSession = await queryClient.fetchQuery({ ...sessionQuery, staleTime: 0 });
    setBusy(false);
    if (!demoSession) {
      toast.error("The local demo session could not be created.");
      return;
    }
    navigate({ to: homeFor(demoSession.roles) });
  }

  return (
    <SiteLayout>
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle className="text-2xl">Login to MediConnect</CardTitle>
            <CardDescription>
              One login for patients, hospitals, ambulance providers, drivers, referral partners and
              the Super Admin.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {session ? (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  You are signed in as <span className="font-medium text-foreground">{session.fullName}</span>.
                </p>
                <Button asChild>
                  <AppLink to={homeFor(session.roles)}>Go to my dashboard</AppLink>
                </Button>
              </div>
            ) : (
              <form ref={loginForm} onSubmit={submit} className="space-y-4">
                {defaultAdmin.data ? (
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="flex items-center gap-2 text-sm font-semibold">
                          <KeyRound className="size-4 text-primary" /> Super Admin credentials
                        </p>
                        <div className="mt-2 space-y-1 text-sm">
                          <p>
                            Username: <code className="rounded bg-background px-1.5 py-0.5 font-semibold">{defaultAdmin.data.username}</code>
                          </p>
                          <p>
                            Password: <code className="rounded bg-background px-1.5 py-0.5 font-semibold">{defaultAdmin.data.password}</code>
                          </p>
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">
                          Demo Super Admin credentials for local and preview access.
                        </p>
                      </div>
                      <Button type="button" variant="outline" size="sm" onClick={fillAdminCredentials}>
                        Use
                      </Button>
                    </div>
                  </div>
                ) : null}
                {selectedDemoLogin ? (
                  <div className="rounded-lg border border-teal/30 bg-accent/50 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold">Demo {selectedDemoLogin.label} credentials</p>
                        <div className="mt-2 space-y-1 text-sm">
                          <p>Username: <code className="rounded bg-background px-1.5 py-0.5 font-semibold">{selectedDemoLogin.username}</code></p>
                          <p>Password: <code className="rounded bg-background px-1.5 py-0.5 font-semibold">{selectedDemoLogin.password}</code></p>
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">Demo mode credentials — stored locally in your browser.</p>
                      </div>
                      <Button type="button" variant="outline" size="sm" onClick={fillSelectedDemoLogin}>
                        Use
                      </Button>
                    </div>
                  </div>
                ) : null}
                <Field
                  label="Email or username"
                  name="login"
                  required
                  autoComplete="username"
                  placeholder="you@example.com"
                />
                <Field label="Password" name="password" type="password" required autoComplete="current-password" />
                <div className="flex items-center justify-between">
                  <ForgotPassword />
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? <Loader2 className="size-4 animate-spin" /> : null} Login
                </Button>
                <p className="text-center text-sm text-muted-foreground">
                  New to MediConnect?{" "}
                  <AppLink to="/register" className="font-medium text-primary hover:underline">
                    Create an account
                  </AppLink>
                </p>
              </form>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          {defaultAdmin.isError ? (
            <Card className="border-destructive/30">
              <CardContent className="p-5 text-sm text-muted-foreground">
                Super Admin credentials could not be loaded. Check the Supabase server configuration.
              </CardContent>
            </Card>
          ) : null}
          <Card>
            <CardContent className="flex gap-3 p-5 text-sm text-muted-foreground">
              <ShieldCheck className="size-5 shrink-0 text-teal" />
              <p>
                Hospitals, ambulance providers and drivers get full access after the MediConnect team
                verifies their documents.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </SiteLayout>
  );
}
