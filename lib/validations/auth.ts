import { z } from "zod";
import { normalizeEmail } from "@/lib/allowlist";

export const emailSchema = z.email("Informe um e-mail válido.").transform(normalizeEmail);

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Informe sua senha.").max(128),
});

export const passwordFieldsSchema = z
  .object({
    name: z.string().trim().min(2, "Informe seu nome.").max(60),
    password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres.").max(128),
    confirmPassword: z.string().min(1, "Confirme sua senha."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  });

export const setupSchema = z.object({ email: emailSchema }).and(passwordFieldsSchema);

export type LoginInput = z.infer<typeof loginSchema>;
export type SetupInput = z.infer<typeof setupSchema>;
