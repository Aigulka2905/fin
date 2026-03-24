import { DocumentCategory } from "@prisma/client";
import { z } from "zod";

export const documentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  category: z.nativeEnum(DocumentCategory).optional(),
  search: z.string().trim().optional(),
});

export const createDocumentSchema = z.object({
  category: z.nativeEnum(DocumentCategory),
});
