import { Prisma, ApplicationStatus } from "@prisma/client";
import { NextRequest } from "next/server";
import { ApiError, handleApiError, ok } from "@/src/lib/api";
import { getAuthUserFromRequest } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";
import { applicationsQuerySchema, createApplicationSchema } from "@/src/lib/validators/application";

function nextNumber(lastNumber?: string | null): string {
  if (!lastNumber) return "BG-2024-001";
  const [prefix, year, serial] = lastNumber.split("-");
  const next = (Number(serial) + 1).toString().padStart(3, "0");
  return `${prefix}-${year}-${next}`;
}

// GET /api/applications
export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthUserFromRequest(req);
    if (!auth) throw new ApiError("Не авторизован", 401);

    const query = applicationsQuerySchema.parse(Object.fromEntries(req.nextUrl.searchParams));

    const where: Prisma.ApplicationWhereInput = {
      userId: auth.sub,
      ...(query.status ? { status: query.status } : {}),
      ...(query.bankId ? { bankId: query.bankId } : {}),
      ...(query.search
        ? {
            OR: [
              { applicationNumber: { contains: query.search, mode: "insensitive" } },
              { bank: { name: { contains: query.search, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    const skip = (query.page - 1) * query.pageSize;

    const [items, total, totalAmount] = await Promise.all([
      prisma.application.findMany({
        where,
        include: { bank: true },
        orderBy: { createdAt: "desc" },
        skip,
        take: query.pageSize,
      }),
      prisma.application.count({ where }),
      prisma.application.aggregate({
        where,
        _sum: { amount: true },
      }),
    ]);

    return ok({
      items,
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
      totalAmount: Number(totalAmount._sum.amount ?? 0),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/applications
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthUserFromRequest(req);
    if (!auth) throw new ApiError("Не авторизован", 401);

    const input = createApplicationSchema.parse(await req.json());

    const bank = await prisma.bank.findUnique({ where: { id: input.bankId } });
    if (!bank) throw new ApiError("Банк не найден", 404);

    const lastApp = await prisma.application.findFirst({
      where: { userId: auth.sub },
      orderBy: { createdAt: "desc" },
      select: { applicationNumber: true },
    });

    const created = await prisma.application.create({
      data: {
        applicationNumber: nextNumber(lastApp?.applicationNumber),
        userId: auth.sub,
        bankId: input.bankId,
        amount: new Prisma.Decimal(input.amount),
        commissionRate: new Prisma.Decimal(input.commissionRate),
        purpose: input.purpose,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        status: ApplicationStatus.SUBMITTED,
        statusHistory: {
          create: {
            status: ApplicationStatus.SUBMITTED,
            note: "Заявка создана клиентом",
          },
        },
      },
      include: { bank: true, statusHistory: true },
    });

    return ok(created, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
