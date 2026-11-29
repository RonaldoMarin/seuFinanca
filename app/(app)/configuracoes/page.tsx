import type { Metadata } from "next";
import { Download, LogOut } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { CategoriesManager } from "@/components/features/categories-manager";
import { SettingsForm } from "@/components/features/settings-form";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { getSettingsData } from "@/lib/data";

export const metadata: Metadata = { title: "Ajustes" };

export default async function ConfiguracoesPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[]; month?: string | string[] }>;
}) {
  const params = await searchParams;
  const view = params.view === "nos" || params.view === "outro" ? params.view : "eu";
  const month = typeof params.month === "string" && /^\d{4}-\d{2}$/.test(params.month) ? params.month : "";
  const { context } = await getSettingsData();
  const firstEmail = context.first.email;
  const secondEmail = context.second.email;

  return (
    <>
      <PageHeader
        title="Ajustes"
        description="Perfil, aparência, divisão do casal, categorias e backup dos seus dados."
      />

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <div className="space-y-4">
          <SettingsForm
            initial={{
              name: context.user.name ?? "",
              splitPercentFirst: context.settings.splitPercentFirst,
              proportionalSplit: context.settings.proportionalSplit,
              reserveMonths: context.settings.reserveMonths,
              savingsTargetPercent: context.settings.savingsTargetPercent,
              firstEmail,
              secondEmail,
            }}
          />
          <CategoriesManager categories={context.categories} />
        </div>

        <div className="space-y-4">
          <Card className="p-6 sm:p-7">
            <CardHeader title="Backup e saída" subtitle="Seus dados ficam neste dispositivo/servidor" />
            <div className="mt-5 space-y-3">
              <Button href={`/api/export?view=${view}&month=${month}`} variant="secondary" className="w-full">
                <Download size={16} aria-hidden /> Exportar CSV do mês
              </Button>
              <form action={logout}>
                <Button type="submit" variant="danger" className="w-full">
                  <LogOut size={16} aria-hidden /> Sair da conta
                </Button>
              </form>
            </div>
            <p className="mt-4 text-[12px] leading-relaxed text-[var(--muted)]">
              Para backup completo, copie o arquivo SQLite do banco (veja o README). O CSV exporta os lançamentos da visão e mês ativos.
            </p>
          </Card>
          <Card className="p-6 sm:p-7">
            <CardHeader title="Segurança" subtitle="Acesso restrito" />
            <p className="mt-4 text-[13px] leading-relaxed text-[var(--muted)]">
              Somente e-mails autorizados entram, com validação na tela, no login e no servidor. Senhas são armazenadas como hash bcrypt e a sessão usa JWT assinado.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}
