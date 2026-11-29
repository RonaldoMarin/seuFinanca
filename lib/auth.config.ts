import type { NextAuthConfig } from "next-auth";
import { isEmailAllowed, normalizeEmail } from "@/lib/allowlist";

/**
 * Configuração sem dependências de banco/native — segura para o Proxy (Node runtime).
 * A camada 2 da allowlist vive aqui (signIn + jwt).
 */
export const authConfig = {
  pages: { signIn: "/login" },
  trustHost: true,
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  providers: [],
  callbacks: {
    signIn({ user }) {
      return isEmailAllowed(user.email);
    },
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id ?? token.sub;
        token.email = normalizeEmail(user.email);
        token.name = user.name ?? token.name;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.email = normalizeEmail(token.email);
        session.user.name = token.name ?? session.user.name;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
