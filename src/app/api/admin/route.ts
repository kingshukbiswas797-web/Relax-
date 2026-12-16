import { handleRouteError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const admin = await requireAuth(req);

    const [
      categoriesCount,
      menuItemsCount,
      diningAreasCount,
      roomsCount,
      galleryImagesCount,
      activePromotionsCount,
      pendingRoomEnquiries,
      pendingTableReservations,
      pendingTestimonials,
      pendingContactMessages,
      totalRoomEnquiries,
      totalTableReservations,
      totalApprovedTestimonials,
      recentRoomEnquiries,
      recentReservations,
      recentContacts,
    ] = await Promise.all([
      prisma.menuCategory.count(),
      prisma.menuItem.count(),
      prisma.diningArea.count(),
      prisma.room.count(),
      prisma.galleryImage.count(),
      prisma.promotion.count({ where: { isActive: true } }),
      prisma.bookingEnquiry.count({ where: { status: "PENDING" } }),
      prisma.tableReservationEnquiry.count({ where: { status: "PENDING" } }),
      prisma.testimonial.count({ where: { status: "PENDING" } }),
      prisma.contactMessage.count({ where: { status: "PENDING" } }),
      prisma.bookingEnquiry.count(),
      prisma.tableReservationEnquiry.count(),
      prisma.testimonial.count({ where: { status: "APPROVED" } }),
      prisma.bookingEnquiry.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          enquiryReference: true,
          guestName: true,
          checkInDate: true,
          checkOutDate: true,
          status: true,
          createdAt: true,
          room: { select: { id: true, name: true } },
        },
      }),
      prisma.tableReservationEnquiry.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          enquiryReference: true,
          guestName: true,
          reservationDate: true,
          preferredTimeSlot: true,
          partySize: true,
          status: true,
          createdAt: true,
          diningArea: { select: { id: true, name: true } },
        },
      }),
      prisma.contactMessage.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          senderName: true,
          subject: true,
          status: true,
          createdAt: true,
        },
      }),
    ]);

    return ok({
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
      metrics: {
        categoriesCount,
        menuItemsCount,
        diningAreasCount,
        roomsCount,
        galleryImagesCount,
        activePromotionsCount,
        pendingRoomEnquiries,
        pendingTableReservations,
        pendingTestimonials,
        pendingContactMessages,
        totalRoomEnquiries,
        totalTableReservations,
        totalApprovedTestimonials,
      },
      recent: {
        roomEnquiries: recentRoomEnquiries,
        reservations: recentReservations,
        contacts: recentContacts,
      },
    });
  } catch (error) {
    return handleRouteError(error, "GET /api/admin");
  }
}
