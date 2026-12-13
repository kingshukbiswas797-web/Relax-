import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminDashboardShell, type RoomAvailabilityRowDTO } from "@/components/admin";
import { requireAdminSession } from "@/lib/auth";
import { formatUtcDateOnly } from "@/lib/booking-engine";
import { prisma } from "@/lib/db";
import { getStorageMode } from "@/lib/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin & Staff CMS",
  description: "Manage Relax hospitality operations in Tehatta.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  let admin;
  try {
    admin = await requireAdminSession();
  } catch {
    redirect("/admin/login");
  }

  let initialAvailability: RoomAvailabilityRowDTO[] = [];
  try {
    const now = new Date();
    const startWindow = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 14)
    );
    const endWindow = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 90)
    );

    const rows = await prisma.roomAvailability.findMany({
      where: {
        date: {
          gte: startWindow,
          lte: endWindow,
        },
      },
      orderBy: { date: "asc" },
      select: {
        id: true,
        roomId: true,
        date: true,
        status: true,
        unitsAvailable: true,
        notes: true,
      },
    });

    initialAvailability = rows.map((r) => ({
      id: r.id,
      roomId: r.roomId,
      date: formatUtcDateOnly(r.date),
      status: r.status,
      unitsAvailable: r.unitsAvailable,
      notes: r.notes,
    }));
  } catch {
    initialAvailability = [];
  }

  return (
    <AdminDashboardShell
      admin={admin}
      initialStorageMode={getStorageMode()}
      initialAvailability={initialAvailability}
    />
  );
}
