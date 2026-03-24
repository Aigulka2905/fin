import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Некорректный email").toLowerCase(),
  password: z.string().min(6, "Пароль должен быть не менее 6 символов"),
});

export type LoginInput = z.infer<typeof loginSchema>;
