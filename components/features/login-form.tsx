"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ArrowLeft, ArrowRight, LockKeyhole, Mail, Sparkles } from "lucide-react";
import { checkEmailAccess, createPassword, type AccessCheck } from "@/app/actions/access";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { loginSchema, setupSchema, type LoginInput, type SetupInput } from "@/lib/validations/auth";

export function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "setup">("email");
  const [email, setEmail] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const loginForm = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const setupForm = useForm<SetupInput>({
    resolver: zodResolver(setupSchema),
    defaultValues: { email: "", name: "", password: "", confirmPassword: "" },
  });

  const genericError = "Não foi possível continuar. Verifique seus dados.";

  async function onLogin(values: LoginInput) {
    setBusy(true);
    setFormError("");
    const access: AccessCheck = await checkEmailAccess(values.email);
    if (access.status === "denied") {
      setBusy(false);
      setFormError(genericError);
      return;
    }
    if (access.status === "needs-password") {
      setEmail(values.email);
      setupForm.setValue("email", values.email);
      setStep("setup");
      setBusy(false);
      return;
    }
    const result = await signIn("credentials", {
      email: values.email,
      password: values.password,
      redirect: false,
    });
    if (result?.error) {
      setFormError(genericError);
      setBusy(false);
      return;
    }
    router.push(callbackUrl);
    router.refresh();
  }

  async function onSetup(values: SetupInput) {
    setBusy(true);
    setFormError("");
    const result = await createPassword(values);
    if (!result.ok) {
      setFormError(result.error);
      setBusy(false);
      return;
    }
    const signed = await signIn("credentials", {
      email: values.email,
      password: values.password,
      redirect: false,
    });
    if (signed?.error) {
      setFormError(genericError);
      setBusy(false);
      return;
    }
    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <div className="login-form-compact">
      {step === "email" ? (
        <>
          <div className="login-form-intro mb-6">
            <span className="login-form-icon mb-4 grid size-12 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <LockKeyhole size={22} aria-hidden />
            </span>
            <h1 className="text-[28px] font-bold tracking-[-0.04em]">Que bom te ver por aqui</h1>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--muted)]">
              Entre para continuar cuidando do que vocês construíram. Um passo de cada vez.
            </p>
          </div>
          <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4" noValidate>
            <div>
              <Label htmlFor="email">E-mail</Label>
              <div className="relative">
                <Mail size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]" aria-hidden />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="voce@email.com"
                  className="pl-11"
                  aria-invalid={Boolean(loginForm.formState.errors.email)}
                  {...loginForm.register("email")}
                />
              </div>
              <FieldError message={loginForm.formState.errors.email?.message} />
            </div>
            <div>
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="Sua senha"
                aria-invalid={Boolean(loginForm.formState.errors.password)}
                {...loginForm.register("password")}
              />
              <FieldError message={loginForm.formState.errors.password?.message} />
            </div>
            {formError ? (
              <p className="rounded-2xl bg-[var(--red)]/10 px-4 py-3 text-[13px] font-medium text-[var(--red)]" role="alert">
                {formError}
              </p>
            ) : null}
            <Button type="submit" size="lg" className="w-full" loading={busy}>
              Entrar <ArrowRight size={17} aria-hidden />
            </Button>
          </form>
          <p className="mt-5 text-center text-[12px] leading-relaxed text-[var(--muted)]">
            Primeiro acesso? Use seu e-mail e uma senha qualquer: nós abrimos a criação de senha.
          </p>
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={() => {
              setStep("email");
              setFormError("");
            }}
            className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--muted)] hover:text-[var(--accent)]"
          >
            <ArrowLeft size={15} aria-hidden /> Voltar
          </button>
          <span className="login-form-icon mb-4 grid size-12 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <Sparkles size={22} aria-hidden />
          </span>
          <h1 className="text-[28px] font-bold tracking-[-0.04em]">Vamos começar com carinho</h1>
          <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--muted)]">
            Primeiro acesso de <span className="break-all font-semibold">{email}</span>. Escolha como quer ser chamada e
            crie sua senha.
          </p>
          <form onSubmit={setupForm.handleSubmit(onSetup)} className="mt-6 space-y-4" noValidate>
            <input type="hidden" {...setupForm.register("email")} />
            <div>
              <Label htmlFor="setup-name">Seu nome</Label>
              <Input id="setup-name" autoComplete="name" placeholder="Como devemos chamar você?" {...setupForm.register("name")} />
              <FieldError message={setupForm.formState.errors.name?.message} />
            </div>
            <div>
              <Label htmlFor="setup-password" hint="mín. 8 caracteres">Senha</Label>
              <Input id="setup-password" type="password" autoComplete="new-password" {...setupForm.register("password")} />
              <FieldError message={setupForm.formState.errors.password?.message} />
            </div>
            <div>
              <Label htmlFor="setup-confirm">Confirmar senha</Label>
              <Input id="setup-confirm" type="password" autoComplete="new-password" {...setupForm.register("confirmPassword")} />
              <FieldError message={setupForm.formState.errors.confirmPassword?.message} />
            </div>
            {formError ? (
              <p className="rounded-2xl bg-[var(--red)]/10 px-4 py-3 text-[13px] font-medium text-[var(--red)]" role="alert">
                {formError}
              </p>
            ) : null}
            <Button type="submit" size="lg" className="w-full" loading={busy}>
              Criar senha e entrar <ArrowRight size={17} aria-hidden />
            </Button>
          </form>
        </>
      )}
    </div>
  );
}
