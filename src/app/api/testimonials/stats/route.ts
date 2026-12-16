import { handleRouteError, ok } from "@/lib/api-response";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const grouped = await prisma.testimonial.groupBy({
      by: ["rating"],
      where: { status: "APPROVED" },
      _count: { _all: true },
    });

    const breakdown: Record<1 | 2 | 3 | 4 | 5, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    let totalApproved = 0;
    let weightedSum = 0;

    for (const row of grouped) {
      const count = row._count._all;
      if (row.rating >= 1 && row.rating <= 5) {
        const key = row.rating as 1 | 2 | 3 | 4 | 5;
        breakdown[key] = count;
        totalApproved += count;
        weightedSum += row.rating * count;
      }
    }

    return ok({
      totalApproved,
      averageRating:
        totalApproved === 0
          ? null
          : Number((weightedSum / totalApproved).toFixed(2)),
      breakdown,
    });
  } catch (error) {
    return handleRouteError(error, "GET /api/testimonials/stats");
  }
}
