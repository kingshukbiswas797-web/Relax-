import { created, handleRouteError, ok } from "@/lib/api-response";
import { hashPassword, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createAdminUserSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

const ADMIN_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function GET(req: Request) {
  try {
    await requireAuth(req, ["ADMIN"]);

    const users = await prisma.adminUser.findMany({
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
      select: ADMIN_USER_SELECT,
    });

    return ok(users);
  } catch (error) {
    return handleRouteError(error, "GET /api/admin/users");
  }
}

export async function POST(req: Request) {
  try {
    await requireAuth(req, ["ADMIN"]);

    const body = await req.json();
    const parsed = createAdminUserSchema.parse(body);

    const passwordHash = await hashPassword(parsed.password);
    const createdUser = await prisma.adminUser.create({
      data: {
        name: parsed.name,
        email: parsed.email,
        passwordHash,
        role: parsed.role,
        isActive: parsed.isActive,
      },
      select: ADMIN_USER_SELECT,
    });

    return created(createdUser);
  } catch (error) {
    return handleRouteError(error, "POST /api/admin/users");
  }
}
