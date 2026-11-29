import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { isEmailAllowed, normalizeEmail } from "@/lib/allowlist";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { authConfig } from "@/lib/auth.config";

const credentialsSchema = z.object({
  email: z.email().transform(normalizeEmail),
  password: z.string().min(8).max(128),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "E-mail e senha",
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Senha", type: "password" },
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        // Camada 2: allowlist no callback de autenticação.
        if (!isEmailAllowed(email)) return null;
        if (!checkRateLimit(`login:${email}`)) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user?.passwordHash) return null;

        const bcrypt = await import("bcryptjs");
        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        return { id: user.id, email: user.email, name: user.name };
      },
    }),
  ],
});
