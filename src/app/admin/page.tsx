import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdminDashboardSnapshotAction } from "@/app/admin/actions";
import { AdminDashboardShell } from "@/components/admin";
import { ErrorState } from "@/components/ui";
import { getSessionAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "CMS & Operations Dashboard",
  description: "Role-based hospitality CMS dashboard for Relax, Tehatta.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminDashboardPage() {
  const sessionAdmin = await getSessionAdmin();
  if (!sessionAdmin) {
    redirect("/admin/login");
  }

  const snapshotResult = await getAdminDashboardSnapshotAction();
  if (!snapshotResult.ok) {
    if (snapshotResult.error.code === "UNAUTHORIZED") {
      redirect("/admin/login");
    }
    return (
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <ErrorState
          title="Unable to load admin dashboard"
          description={snapshotResult.error.message}
        />
      </section>
    );
  }

  return <AdminDashboardShell initialData={snapshotResult.data} />;
}
