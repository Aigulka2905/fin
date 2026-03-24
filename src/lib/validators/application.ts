import { ApplicationStatus } from "@prisma/client";
import { z } from "zod";

export const applicationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
  status: z.nativeEnum(ApplicationStatus).optional(),
  bankId: z.string().cuid().optional(),
});

export const createApplicationSchema = z.object({
  bankId: z.string().cuid("Некорректный bankId"),
  amount: z.coerce.number().positive("Сумма должна быть больше 0"),
  commissionRate: z.coerce.number().min(0).max(100),
  purpose: z.string().trim().min(2).max(1000).optional(),
  expiresAt: z.string().datetime().optional(),
});

export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;
