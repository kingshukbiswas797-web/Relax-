import { NextRequest } from "next/server";
import { apiOk, handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getStorageMode } from "@/lib/env";

export async function GET(req: NextRequest) {
  try {
    const admin = await requireAdminSession(req, ["ADMIN", "STAFF"]);

    const [
      pendingRoomEnquiries,
      pendingTableReservations,
      pendingTestimonials,
      pendingContactMessages,
      totalMenuItems,
      totalRooms,
      totalDiningAreas,
      totalGalleryImages,
    ] = await Promise.all([
      prisma.bookingEnquiry.count({ where: { status: "PENDING" } }),
      prisma.tableReservationEnquiry.count({ where: { status: "PENDING" } }),
      prisma.testimonial.count({ where: { status: "PENDING" } }),
      prisma.contactMessage.count({ where: { status: "PENDING" } }),
      prisma.menuItem.count(),
      prisma.room.count(),
      prisma.diningArea.count(),
      prisma.galleryImage.count(),
    ]);

    return apiOk({
      counts: {
        pendingRoomEnquiries,
        pendingTableReservations,
        pendingTestimonials,
        pendingContactMessages,
        totalMenuItems,
        totalRooms,
        totalDiningAreas,
        totalGalleryImages,
      },
      storageMode: getStorageMode(),
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
