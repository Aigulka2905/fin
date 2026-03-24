import { ApplicationStatus } from "@prisma/client";
import { startOfMonth } from "date-fns";
import { NextRequest } from "next/server";
import { ApiError, handleApiError, ok } from "@/src/lib/api";
import { getAuthUserFromRequest } from "@/src/lib/auth";
import { prisma } from "@/src/lib/prisma";

// GET /api/dashboard
export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthUserFromRequest(req);
    if (!auth) throw new ApiError("Не авторизован", 401);

    const [activeApplication, activeCount, issuedThisMonth, appsForRate, banks] = await Promise.all([
      prisma.application.findFirst({
        where: { userId: auth.sub, status: { in: [ApplicationStatus.SUBMITTED, ApplicationStatus.IN_REVIEW, ApplicationStatus.BANK_REQUESTED_DOCS, ApplicationStatus.APPROVED] } },
        orderBy: { createdAt: "desc" },
        include: { bank: true, statusHistory: { orderBy: { createdAt: "asc" } } },
      }),
      prisma.application.count({
        where: {
          userId: auth.sub,
          status: { in: [ApplicationStatus.SUBMITTED, ApplicationStatus.IN_REVIEW, ApplicationStatus.BANK_REQUESTED_DOCS, ApplicationStatus.APPROVED] },
        },
      }),
      prisma.application.count({
        where: {
          userId: auth.sub,
          status: ApplicationStatus.ISSUED,
          issuedAt: { gte: startOfMonth(new Date()) },
        },
      }),
      prisma.application.findMany({
        where: {
          userId: auth.sub,
          status: { in: [ApplicationStatus.ISSUED, ApplicationStatus.APPROVED, ApplicationStatus.IN_REVIEW] },
        },
        select: { commissionRate: true, amount: true },
      }),
      prisma.bank.findMany({ orderBy: { name: "asc" }, take: 10 }),
    ]);

    const avgRate =
      appsForRate.length === 0
        ? 0
        : Number(
            (
              appsForRate.reduce((sum, item) => sum + Number(item.commissionRate), 0) / appsForRate.length
            ).toFixed(2),
          );

    const expectedSavings = Number(
      appsForRate
        .reduce((sum, item) => {
          const amount = Number(item.amount);
          const marketRate = 4.5;
          const userRate = Number(item.commissionRate);
          return sum + amount * ((marketRate - userRate) / 100);
        }, 0)
        .toFixed(2),
    );

    return ok({
      activeApplication,
      stats: {
        activeCount,
        issuedThisMonth,
        averageRate: avgRate,
        expectedSavings,
      },
      partnerBanks: banks,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
