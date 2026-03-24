import { NextRequest } from "next/server";
import { ApiError, handleApiError, ok } from "@/src/lib/api";
import { getAuthUserFromRequest } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";
import { updateProfileSchema } from "@/src/lib/validators/profile";

// GET /api/profile
export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthUserFromRequest(req);
    if (!auth) throw new ApiError("Не авторизован", 401);

    const user = await prisma.user.findUnique({
      where: { id: auth.sub },
      select: {
        id: true,
        email: true,
        companyName: true,
        inn: true,
        kpp: true,
        ogrn: true,
        okved: true,
        legalAddress: true,
        contactPhone: true,
        contactEmail: true,
        directorName: true,
        createdAt: true,
      },
    });

    if (!user) throw new ApiError("Пользователь не найден", 404);

    return ok(user);
  } catch (error) {
    return handleApiError(error);
  }
}

// PUT /api/profile
export async function PUT(req: NextRequest) {
  try {
    const auth = await getAuthUserFromRequest(req);
    if (!auth) throw new ApiError("Не авторизован", 401);

    const payload = updateProfileSchema.parse(await req.json());

    const updated = await prisma.user.update({
      where: { id: auth.sub },
      data: payload,
      select: {
        id: true,
        email: true,
        companyName: true,
        inn: true,
        kpp: true,
        ogrn: true,
        okved: true,
        legalAddress: true,
        contactPhone: true,
        contactEmail: true,
        directorName: true,
        updatedAt: true,
      },
    });

    return ok(updated);
  } catch (error) {
    return handleApiError(error);
  }
}
