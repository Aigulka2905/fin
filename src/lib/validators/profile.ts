import { z } from "zod";

export const updateProfileSchema = z.object({
  companyName: z.string().min(2).max(255),
  inn: z.string().regex(/^\d{10}|\d{12}$/, "ИНН должен содержать 10 или 12 цифр"),
  kpp: z.string().regex(/^\d{9}$/, "КПП должен содержать 9 цифр").optional().nullable(),
  ogrn: z.string().regex(/^\d{13}$/, "ОГРН должен содержать 13 цифр"),
  okved: z.string().max(32).optional().nullable(),
  legalAddress: z.string().max(500).optional().nullable(),
  contactPhone: z.string().max(32).optional().nullable(),
  contactEmail: z.string().email().optional().nullable(),
  directorName: z.string().max(255).optional().nullable(),
});
