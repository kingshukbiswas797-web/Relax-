import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin";
import { getSessionAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Staff & Admin Sign In",
  description: "Protected staff and administrator sign-in for Relax, Tehatta.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLoginPage() {
  const admin = await getSessionAdmin();
  if (admin) {
    redirect("/admin");
  }

  return (
    <section className="mx-auto flex min-h-[75vh] max-w-7xl items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <AdminLoginForm />
    </section>
  );
}
