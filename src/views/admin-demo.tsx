import { AdminDemoPanel } from "@/components/dash/AdminDemoPanel";
import { SiteLayout } from "@/components/site/SiteLayout";

export function AdminDemoPage() {
  return (
    <SiteLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <AdminDemoPanel showSectionNavigation />
      </div>
    </SiteLayout>
  );
}
