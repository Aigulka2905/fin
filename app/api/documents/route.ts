import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DocumentCategory } from "@prisma/client";
import { NextRequest } from "next/server";
import { ApiError, handleApiError, ok } from "@/src/lib/api";
import { getAuthUserFromRequest } from "@/src/lib/auth";
import { env } from "@/src/lib/env";
import { prisma } from "@/src/lib/prisma";
import { createDocumentSchema, documentsQuerySchema } from "@/src/lib/validators/document";

const ALLOWED_MIME = new Set(["application/pdf"]);

// GET /api/documents
export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthUserFromRequest(req);
    if (!auth) throw new ApiError("Не авторизован", 401);

    const query = documentsQuerySchema.parse(Object.fromEntries(req.nextUrl.searchParams));
    const skip = (query.page - 1) * query.pageSize;

    const where = {
      userId: auth.sub,
      ...(query.category ? { category: query.category } : {}),
      ...(query.search
        ? {
            originalName: {
              contains: query.search,
              mode: "insensitive" as const,
            },
          }
        : {}),
    };

    const [items, total, grouped] = await Promise.all([
      prisma.document.findMany({
        where,
        orderBy: { uploadedAt: "desc" },
        skip,
        take: query.pageSize,
      }),
      prisma.document.count({ where }),
      prisma.document.groupBy({
        by: ["category"],
        where: { userId: auth.sub },
        _count: { _all: true },
      }),
    ]);

    const categories = Object.values(DocumentCategory).reduce<Record<DocumentCategory, number>>(
      (acc, category) => {
        acc[category] = grouped.find((g) => g.category === category)?._count._all ?? 0;
        return acc;
      },
      {
        CONSTITUTIONAL: 0,
        FINANCIAL: 0,
        LEGAL: 0,
        OTHER: 0,
      },
    );

    return ok({
      categories,
      items,
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/documents
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthUserFromRequest(req);
    if (!auth) throw new ApiError("Не авторизован", 401);

    const formData = await req.formData();
    const file = formData.get("file");
    const category = formData.get("category");

    const parsed = createDocumentSchema.parse({ category });

    if (!(file instanceof File)) {
      throw new ApiError("Файл обязателен", 400);
    }

    if (!ALLOWED_MIME.has(file.type)) {
      throw new ApiError("Разрешены только PDF файлы", 400);
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const safeName = `${randomUUID()}.pdf`;
    const relativePath = path.join(env.UPLOAD_DIR, safeName);
    const absoluteDir = path.join(process.cwd(), env.UPLOAD_DIR);
    const absolutePath = path.join(process.cwd(), relativePath);

    await mkdir(absoluteDir, { recursive: true });
    await writeFile(absolutePath, bytes);

    const created = await prisma.document.create({
      data: {
        userId: auth.sub,
        filename: safeName,
        originalName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        category: parsed.category,
        storagePath: relativePath,
      },
    });

    return ok(created, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
