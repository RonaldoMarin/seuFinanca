import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { isEmailAllowed } from "@/lib/allowlist";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

/** Camada 3: protege todas as rotas, com verificação adicional da allowlist. */
export default auth((request) => {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/login") {
    if (request.auth?.user && isEmailAllowed(request.auth.user.email)) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  const user = request.auth?.user;
  if (!user || !user.id || !isEmailAllowed(user.email)) {
    const login = new URL("/login", request.url);
    login.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!api/auth|_next/static|_next/image|favicon.ico|manifest.webmanifest|icon.svg|apple-icon.png|icon-192.png|icon-512.png|snoopy|.*\\.(?:png|jpg|jpeg|webp|gif|svg|ico)).*)",
  ],
};
