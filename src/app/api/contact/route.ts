import type { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import {
  created,
  handleRouteError,
  ok,
  rateLimited,
} from "@/lib/api-response";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getRateLimitConfig } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { contactQuerySchema, createContactMessageSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await requireAuth(req);
    const sp = req.nextUrl.searchParams;
    const query = contactQuerySchema.parse({
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
      status: sp.get("status") ?? undefined,
    });

    const where: Prisma.ContactMessageWhereInput = {};
    if (query.status) {
      where.status = query.status;
    }

    const skip = (query.page - 1) * query.pageSize;
    const [items, total] = await Promise.all([
      prisma.contactMessage.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: query.pageSize,
        include: {
          handledBy: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      }),
      prisma.contactMessage.count({ where }),
    ]);

    return ok(items, {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    });
  } catch (error) {
    return handleRouteError(error, "GET /api/contact");
  }
}

export async function POST(req: Request) {
  try {
    const clientIp = getClientIp(req);
    const { formMax, windowMs } = getRateLimitConfig();
    const rl = checkRateLimit("contact", clientIp, formMax, windowMs);
    if (!rl.allowed) {
      return rateLimited(rl.retryAfterSeconds);
    }

    const body = await req.json();
    const parsed = createContactMessageSchema.parse(body);

    const message = await prisma.contactMessage.create({
      data: {
        userId: null,
        senderName: parsed.senderName,
        senderEmail: parsed.senderEmail ?? null,
        senderPhone: parsed.senderPhone ?? null,
        subject: parsed.subject,
        message: parsed.message,
        enquiryTopic: parsed.enquiryTopic ?? null,
        status: "PENDING",
        internalNotes: null,
        handledById: null,
        ipAddress: clientIp || null,
      },
      select: {
        id: true,
        senderName: true,
        senderEmail: true,
        senderPhone: true,
        subject: true,
        message: true,
        enquiryTopic: true,
        status: true,
        createdAt: true,
      },
    });

    return created(message);
  } catch (error) {
    return handleRouteError(error, "POST /api/contact");
  }
}
