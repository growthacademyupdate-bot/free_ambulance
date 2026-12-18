import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, LayoutDashboard, Menu, Phone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { DEMO_DASHBOARD_OPTIONS } from "@/lib/demo-logins";
import { AppLink } from "@/lib/navigation";
import { homeFor, sessionQuery } from "@/lib/session";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/hospitals", label: "Hospitals" },
  { to: "/ambulances", label: "Ambulances" },
  { to: "/drivers", label: "Drivers" },
  { to: "/services", label: "Services" },
  { to: "/partners", label: "Partners" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

function AccountButtons({ onNavigate }: { onNavigate?: () => void }) {
  const { data: session } = useQuery(sessionQuery);
  if (session) {
    return (
      <Button asChild {...(onNavigate ? { onClick: onNavigate } : {})}>
        <AppLink to={homeFor(session.roles)}>My dashboard</AppLink>
      </Button>
    );
  }
  return (
    <>
      <Button asChild variant="ghost" {...(onNavigate ? { onClick: onNavigate } : {})}>
        <AppLink to="/auth">Login</AppLink>
      </Button>
      <DashboardsMenu {...(onNavigate ? { onNavigate } : {})} />
      <Button asChild {...(onNavigate ? { onClick: onNavigate } : {})}>
        <AppLink to="/register">Register</AppLink>
      </Button>
    </>
  );
}

function DashboardsMenu({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <details className="group relative">
      <summary className="flex h-9 cursor-pointer list-none items-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium shadow-sm hover:bg-accent hover:text-accent-foreground [&::-webkit-details-marker]:hidden">
        <LayoutDashboard className="size-4" /> Dashboards <ChevronDown className="size-4" />
      </summary>
      <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
        <p className="px-2 py-1.5 text-sm font-semibold">Choose a demo dashboard</p>
        <div className="-mx-1 my-1 h-px bg-muted" />
        {DEMO_DASHBOARD_OPTIONS.map((dashboard) => (
          <AppLink
            key={dashboard.role}
            to="/auth"
            search={{ demoRole: dashboard.role }}
            {...(onNavigate ? { onClick: onNavigate } : {})}
            className="flex items-center justify-between gap-3 rounded-sm px-2 py-2 text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <span>{dashboard.label}</span>
            <span className="text-xs text-muted-foreground">Demo login</span>
          </AppLink>
        ))}
      </div>
    </details>
  );
}

export function SiteLayout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <AppLink to="/" aria-label="MediConnect home">
            <Logo />
          </AppLink>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {NAV.map((n) => (
              <AppLink
                key={n.to}
                to={n.to}
                className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                activeProps={{ className: "text-primary" }}
              >
                {n.label}
              </AppLink>
            ))}
          </nav>
          <div className="hidden items-center gap-2 lg:flex">
            <AccountButtons />
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
        {open ? (
          <div className="border-t bg-background px-4 py-4 lg:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile">
              {NAV.map((n) => (
                <AppLink
                  key={n.to}
                  to={n.to}
                  onClick={() => setOpen(false)}
                  className="rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
                >
                  {n.label}
                </AppLink>
              ))}
            </nav>
            <div className="mt-3 flex flex-wrap gap-2">
              <AccountButtons onNavigate={() => setOpen(false)} />
            </div>
          </div>
        ) : null}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t bg-sidebar text-sidebar-foreground">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
          <div className="md:col-span-1">
            <Logo light />
            <p className="mt-3 text-sm text-sidebar-foreground/70">
              Hospitals, ambulances and patients on one platform, with clear fares and verified
              partners.
            </p>
          </div>
        </div>
        <div className="border-t border-sidebar-border">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-sidebar-foreground/60 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>© MediConnect. All rights reserved.</p>
            <p className="flex items-center gap-1.5">
              <Phone className="size-3.5" /> In a life-threatening emergency, also call 108.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function PageHero({ title, lead, children }: { title: string; lead: string; children?: ReactNode }) {
  return (
    <section className="bg-hero text-primary-foreground">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
        <h1 className="max-w-3xl text-3xl font-extrabold sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-base text-primary-foreground/85">{lead}</p>
        {children ? <div className="mt-6 flex flex-wrap gap-3">{children}</div> : null}
      </div>
    </section>
  );
}

export function Section({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`mx-auto max-w-7xl px-4 py-14 sm:px-6 ${className}`}>{children}</section>
  );
}
