import { useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Ambulance,
  Bell,
  ClipboardList,
  CircleHelp,
  Home,
  Hospital,
  IdCard,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  Settings,
  UserRoundPlus,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";
import { AppLink, useAppLocation, useAppNavigate } from "@/lib/navigation";
import { ROLE_LABEL, type Role } from "@/lib/format";
import { clearDemoSession, primaryRole, type SessionInfo } from "@/lib/session";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  hash?: string;
}

const NAV: Record<Role, NavItem[]> = {
  super_admin: [
    { to: "/admin", label: "Overview", icon: LayoutDashboard, exact: true, hash: "overview" },
    { to: "/admin", label: "Hospitals", icon: Hospital, hash: "hospitals" },
    { to: "/admin", label: "Ambulances", icon: Ambulance, hash: "ambulances" },
    { to: "/admin", label: "Drivers", icon: IdCard, hash: "drivers" },
    { to: "/admin", label: "Bookings", icon: ClipboardList, hash: "bookings" },
    { to: "/admin", label: "Registrations", icon: UserRoundPlus, hash: "registrations" },
    { to: "/wallet", label: "Wallet", icon: Wallet },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/account", label: "Account", icon: Settings },
    { to: "/support", label: "Support", icon: CircleHelp },
    { to: "/invoice", label: "Invoices", icon: ReceiptText },
  ],
  hospital: [
    { to: "/hospital", label: "Overview", icon: LayoutDashboard, exact: true },
    { to: "/wallet", label: "Wallet", icon: Wallet },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/account", label: "Account", icon: Settings },
    { to: "/support", label: "Support", icon: CircleHelp },
    { to: "/invoice", label: "Invoices", icon: ReceiptText },
  ],
  provider: [
    { to: "/provider", label: "Overview", icon: LayoutDashboard, exact: true },
    { to: "/wallet", label: "Wallet", icon: Wallet },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/account", label: "Account", icon: Settings },
    { to: "/support", label: "Support", icon: CircleHelp },
    { to: "/invoice", label: "Invoices", icon: ReceiptText },
  ],
  driver: [
    { to: "/driver", label: "Overview", icon: LayoutDashboard, exact: true },
    { to: "/wallet", label: "Wallet", icon: Wallet },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/account", label: "Account", icon: Settings },
    { to: "/support", label: "Support", icon: CircleHelp },
    { to: "/invoice", label: "Invoices", icon: ReceiptText },
  ],
  patient: [
    { to: "/patient", label: "Overview", icon: LayoutDashboard, exact: true },
    { to: "/wallet", label: "Wallet", icon: Wallet },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/account", label: "Account", icon: Settings },
    { to: "/support", label: "Support", icon: CircleHelp },
    { to: "/invoice", label: "Invoices", icon: ReceiptText },
  ],
  referral: [
    { to: "/referral", label: "Overview", icon: LayoutDashboard, exact: true },
    { to: "/wallet", label: "Wallet", icon: Wallet },
    { to: "/notifications", label: "Notifications", icon: Bell },
    { to: "/account", label: "Account", icon: Settings },
    { to: "/support", label: "Support", icon: CircleHelp },
    { to: "/invoice", label: "Invoices", icon: ReceiptText },
  ],
};

function NavList({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const { pathname, hash } = useAppLocation();
  return (
    <nav className="flex flex-col gap-0.5" aria-label="Dashboard">
      {items.map((item) => (
        <AppLink
          key={item.hash ? `${item.to}#${item.hash}` : item.to}
          to={item.to}
          {...(item.hash ? { hash: item.hash } : {})}
          {...(onNavigate ? { onClick: onNavigate } : {})}
          activeOptions={{ exact: item.exact ?? false, includeHash: Boolean(item.hash) }}
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground" }}
          aria-current={
            pathname === item.to &&
            (!item.hash || hash.replace(/^#/, "") === item.hash || (item.hash === "overview" && hash === ""))
              ? "page"
              : undefined
          }
        >
          <item.icon className="size-4 shrink-0" />
          <span className="truncate">{item.label}</span>
        </AppLink>
      ))}
    </nav>
  );
}

export function DashboardLayout({ session, children }: { session: SessionInfo; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const navigate = useAppNavigate();
  const queryClient = useQueryClient();
  const role = primaryRole(session.roles);
  const items = role ? NAV[role] : [];

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    if (session.isDemo) clearDemoSession();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const sidebar = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col bg-sidebar p-4">
      <AppLink to="/" className="px-2 py-1" {...(onNavigate ? { onClick: onNavigate } : {})}>
        <Logo light />
      </AppLink>
      <p className="mt-4 px-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">
        {role ? ROLE_LABEL[role] : "Account"}
      </p>
      <div className="mt-2 flex-1 overflow-y-auto">
        <NavList items={items} {...(onNavigate ? { onNavigate } : {})} />
      </div>
      <Button
        asChild
        variant="ghost"
        className="justify-start gap-3 text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      >
        <AppLink to="/" {...(onNavigate ? { onClick: onNavigate } : {})}>
          <Home className="size-4" /> Back to website
        </AppLink>
      </Button>
      <Button
        variant="ghost"
        onClick={signOut}
        className="mt-3 justify-start gap-3 text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      >
        <LogOut className="size-4" /> Log out
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <aside className="no-print sticky top-0 hidden h-screen lg:block">{sidebar()}</aside>
      <div className="flex min-w-0 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b bg-background/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 border-0 p-0">
                <SheetTitle className="sr-only">Menu</SheetTitle>
                {sidebar(() => setOpen(false))}
              </SheetContent>
            </Sheet>
            <p className="truncate text-sm text-muted-foreground">
              Signed in as <span className="font-medium text-foreground">{session.fullName}</span>
            </p>
          </div>
        </header>
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
