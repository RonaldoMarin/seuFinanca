"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Plus, Trash2, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteIncome, undoDeleteIncome } from "@/app/actions/incomes";
import { IncomeForm } from "@/components/features/income-form";
import { useToast } from "@/components/providers/toast-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { Sheet } from "@/components/ui/sheet";
import type { IncomeRow } from "@/lib/data";
import { formatBRL } from "@/lib/utils/money";

const typeLabels: Record<string, string> = {
  SALARIO: "Salário",
  VALE_ALIMENTACAO: "Vale-alimentação",
  VALE_TRANSPORTE: "Vale-transporte",
  EXTRA: "Extra",
  OUTRO: "Outro",
};

export function IncomeList({ rows, month, canAdd }: { rows: IncomeRow[]; month: string; canAdd: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<IncomeRow | null>(null);
  const [deleting, setDeleting] = useState<IncomeRow | null>(null);
  const [confirming, setConfirming] = useState(false);

  const total = rows.reduce((sum, row) => sum + row.amountCents, 0);

  async function confirmDelete() {
    if (!deleting) return;
    setConfirming(true);
    const result = await deleteIncome(deleting.id);
    setConfirming(false);
    const target = deleting;
    setDeleting(null);
    if (!result.ok) {
      toast({ message: result.error, tone: "error" });
      return;
    }
    router.refresh();
    toast({
      message: "Entrada excluída.",
      actionLabel: "Desfazer",
      onAction: () => {
        void undoDeleteIncome(target.id).then((undo) => {
          if (undo.ok) {
            router.refresh();
            toast({ message: "Exclusão desfeita.", tone: "success" });
          }
        });
      },
    });
  }

  return (
    <>
      <div className="mb-5 flex items-center justify-between rounded-[22px] border border-[var(--line)] bg-[var(--accent-soft)] px-5 py-4">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wide text-[var(--muted)]">Total no mês</p>
          <p className="mt-0.5 text-[22px] font-bold tabular tracking-tight">{formatBRL(total)}</p>
        </div>
        <Badge tone="accent">{rows.length} entradas</Badge>
      </div>

      {rows.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Wallet}
            title="Nenhuma entrada neste mês"
            description="Cadastre salário, vales ou trabalhos extras para ver as previsões."
            action={canAdd ? <Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={16} /> Nova entrada</Button> : undefined}
          />
        </div>
      ) : (
        <div className="card divide-y divide-[var(--line)] overflow-hidden">
          <AnimatePresence initial={false}>
            {rows.map((row) => (
              <motion.div
                key={row.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-3 px-4 py-3.5 sm:px-5"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[var(--green)]/12 text-[var(--green)]">
                  <Wallet size={18} aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate text-[14px] font-semibold">{row.description}</p>
                    {row.virtual ? <Badge>Recorrente</Badge> : null}
                    {row.type === "VALE_ALIMENTACAO" || row.type === "VALE_TRANSPORTE" ? (
                      <Badge tone="warning">Restrito</Badge>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                    Dia {row.day} · {typeLabels[row.type] ?? "Outro"} · {row.personName}
                  </p>
                </div>
                <p className="shrink-0 text-[14px] font-semibold tabular">{formatBRL(row.amountCents)}</p>
                {row.canEdit ? (
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Editar ${row.description}`}
                      onClick={() => { setEditing(row); setFormOpen(true); }}
                      className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                    >
                      <Pencil size={16} aria-hidden />
                    </button>
                    <button
                      type="button"
                      aria-label={`Excluir ${row.description}`}
                      onClick={() => setDeleting(row)}
                      className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--red)]/10 hover:text-[var(--red)]"
                    >
                      <Trash2 size={16} aria-hidden />
                    </button>
                  </div>
                ) : null}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {canAdd ? (
        <button
          type="button"
          onClick={() => { setEditing(null); setFormOpen(true); }}
          aria-label="Adicionar entrada"
          className="glass fixed bottom-[calc(env(safe-area-inset-bottom)+84px)] right-5 z-30 grid size-14 place-items-center rounded-full border border-[var(--line)] bg-[var(--accent)] text-white shadow-xl transition-transform active:scale-95 lg:bottom-8 lg:right-9"
        >
          <Plus size={24} aria-hidden />
        </button>
      ) : null}

      <IncomeForm open={formOpen} onClose={() => setFormOpen(false)} income={editing} month={month} />
      <Sheet
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Excluir entrada?"
        description={deleting ? `“${deleting.description}” será removida.` : undefined}
        footer={
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setDeleting(null)}>Cancelar</Button>
            <Button variant="danger" className="flex-1" loading={confirming} onClick={confirmDelete}>Excluir</Button>
          </div>
        }
      >
        <p className="text-[14px] leading-relaxed text-[var(--muted)]">Você poderá desfazer a exclusão logo em seguida.</p>
      </Sheet>
    </>
  );
}
