import { NextRequest } from "next/server";
import { ApiError, handleApiError, ok } from "@/src/lib/api";
import { getAuthUserFromRequest } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";

// GET /api/applications/[id]
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await getAuthUserFromRequest(req);
    if (!auth) throw new ApiError("Не авторизован", 401);

    const { id } = await params;

    const application = await prisma.application.findFirst({
      where: {
        id,
        userId: auth.sub,
      },
      include: {
        bank: true,
        statusHistory: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!application) throw new ApiError("Заявка не найдена", 404);

    return ok(application);
  } catch (error) {
    return handleApiError(error);
  }
}
