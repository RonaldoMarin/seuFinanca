import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { LoginForm } from "@/components/features/login-form";

export const metadata: Metadata = { title: "Entrar" };

function safeCallback(value: string | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  return value;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string | string[] }>;
}) {
  const session = await auth();
  if (session?.user) redirect("/");
  const params = await searchParams;
  const raw = Array.isArray(params.callbackUrl) ? params.callbackUrl[0] : params.callbackUrl;

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4 py-12">
      <div className="pointer-events-none absolute -left-32 -top-32 size-[420px] rounded-full bg-[var(--accent)]/12 blur-[100px]" aria-hidden />
      <div className="pointer-events-none absolute -bottom-40 -right-24 size-[380px] rounded-full bg-[var(--green)]/10 blur-[110px]" aria-hidden />
      <div className="relative w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 grid size-14 place-items-center rounded-[20px] bg-[var(--accent)] text-white shadow-lg">
            <span className="text-[24px] font-bold leading-none tracking-[-0.08em]">sF</span>
          </div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">seuFinança</p>
        </div>
        <LoginForm callbackUrl={safeCallback(raw)} />
        <p className="mt-6 text-center text-[11px] text-[var(--muted)]">
          Acesso privado · apenas pessoas autorizadas
        </p>
      </div>
    </main>
  );
}
