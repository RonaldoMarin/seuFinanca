import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { SnoopyImage, SpecialLoginArt, SpecialOnly } from "@/components/features/special-decor";
import { LoginControls } from "@/components/features/login-controls";
import { LoginForm } from "@/components/features/login-form";
import { LoginQuote } from "@/components/features/login-quote";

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
    <main className="login-bg login-compact-page relative min-h-dvh">
      <LoginControls />

      <div className="relative mx-auto grid min-h-dvh w-full max-w-[1440px] xl:grid-cols-2">
        {/* Tablet e celular: um cabeçalho integrado, sem bloco solto. */}
        <header className="login-hero border-b border-[var(--line)] px-5 pb-7 pt-16 sm:px-8 xl:hidden">
          <div className="mx-auto flex w-full max-w-md flex-col items-center text-center">
            <div className="flex items-center justify-center gap-3">
              <div className="grid size-11 shrink-0 place-items-center rounded-[16px] bg-[var(--accent)] text-white shadow-lg">
                <span className="text-[22px] font-bold leading-none tracking-[-0.08em]">sF</span>
              </div>
              <div className="text-left">
                <p className="text-[15px] font-bold tracking-tight">seuFinança</p>
                <p className="text-[11px] text-[var(--muted)]">Finanças do casal</p>
              </div>
            </div>
            <p className="font-book mx-auto mt-3 max-w-xs text-[14px] leading-snug text-[var(--fg)]">
              Cuidar do hoje também é cuidar do amanhã.
            </p>
            <SpecialOnly>
              <SnoopyImage variant="two" className="mt-2 h-[92px] w-auto" alt="Cachorrinho" />
            </SpecialOnly>
            <SpecialOnly className="mt-2 flex justify-center">
              <SpecialLoginArt />
            </SpecialOnly>
          </div>
        </header>

        {/* Notebook e monitor: painel lateral equilibrado, conteúdo centralizado. */}
        <section className="login-hero hidden min-w-0 flex-col justify-center border-r border-[var(--line)] px-8 py-10 xl:flex xl:px-12 xl:py-12 2xl:px-14 2xl:py-16">
          <div className="mx-auto flex w-full max-w-lg flex-col gap-5">
            <div className="flex flex-wrap items-center gap-3">
              <SpecialOnly>
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--accent-soft)]">
                  <SnoopyImage variant="two" className="size-7" alt="Cachorrinho" />
                </span>
              </SpecialOnly>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--accent)]">
                seuFinança · para casais
              </p>
              <SpecialLoginArt />
            </div>

            <div>
              <h1 className="font-book text-[clamp(2rem,2.8vw,3rem)] leading-[1.1] tracking-tight text-[var(--fg)]">
                Cuidar do hoje também é cuidar do amanhã.
              </h1>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[var(--muted)] xl:text-[16px]">
                Entradas, gastos, metas e previsões em um só lugar — simples, bonito e feito para vocês dois.
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                {["Eu / Ela / Nós", "Metas e reserva", "Previsão de 6 meses"].map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-[var(--line)] bg-[var(--card-2)] px-3 py-1.5 text-[12px] font-semibold text-[var(--muted)]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <SpecialOnly>
              <div className="login-pet-figure relative flex flex-col items-center">
                <span
                  className="pointer-events-none absolute bottom-3 left-1/2 h-14 w-48 -translate-x-1/2 rounded-full bg-[var(--accent-soft)] blur-2xl"
                  aria-hidden
                />
                <SnoopyImage
                  variant="main"
                  className="relative h-[180px] w-auto animate-float-soft 2xl:h-[210px]"
                  alt="Cachorrinho ao lado de livros"
                  priority
                />
                <p className="font-book relative mt-1 text-center text-[13px] italic text-[var(--muted)]">
                  Um caderno, um café e um cachorro de estimação.
                </p>
              </div>
            </SpecialOnly>

            <LoginQuote className="login-pet-quote mt-0" />
          </div>
        </section>

        {/* Formulário: mesmo fundo, sem card flutuante desconectado. */}
        <section className="login-form-section flex min-w-0 flex-col px-5 pb-12 pt-8 sm:px-8 xl:justify-center xl:px-10 xl:py-12 2xl:px-16">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-6 hidden items-center gap-2 xl:flex">
              <span className="h-px w-8 bg-[var(--line)]" aria-hidden />
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--muted)]">
                Acesso ao seu espaço
              </p>
            </div>

            <LoginForm callbackUrl={safeCallback(raw)} />

            <div className="mt-7 border-t border-[var(--line)] pt-5 xl:hidden">
              <LoginQuote className="mt-0" />
            </div>

            <p className="mt-6 text-center text-[11px] leading-relaxed text-[var(--muted)]">
              Acesso privado · só vocês dois entram aqui
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
