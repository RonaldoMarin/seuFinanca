"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Plus, ReceiptText, Search, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { deleteExpense, undoDeleteExpense } from "@/app/actions/expenses";
import { CategoryIcon } from "@/components/features/category-icon";
import { ExpenseForm } from "@/components/features/expense-form";
import { useToast } from "@/components/providers/toast-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { Input, Label, Select } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import type { ExpenseRow } from "@/lib/data";
import { isVoucherPayment, paymentMethodLabels } from "@/lib/finance";
import { formatBRL } from "@/lib/utils/money";
import { formatDateBR } from "@/lib/utils/date";
import { fromDateInput } from "@/lib/utils/date";

export function ExpenseList({
  rows,
  categories,
  month,
  canAdd,
}: {
  rows: ExpenseRow[];
  categories: Array<{ id: string; name: string }>;
  month: string;
  canAdd: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [type, setType] = useState("");
  const [person, setPerson] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ExpenseRow | null>(null);
  const [deleting, setDeleting] = useState<ExpenseRow | null>(null);
  const [confirming, setConfirming] = useState(false);

  const people = useMemo(() => [...new Set(rows.map((row) => row.personName))], [rows]);
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("pt-BR");
    return rows.filter((row) => {
      if (term && !`${row.description} ${row.categoryName} ${row.personName}`.toLocaleLowerCase("pt-BR").includes(term)) return false;
      if (category && row.categoryId !== category) return false;
      if (type && row.type !== type) return false;
      if (person && row.personName !== person) return false;
      return true;
    });
  }, [rows, search, category, type, person]);

  const totalFiltered = filtered.reduce((sum, row) => sum + row.amountCents, 0);

  async function confirmDelete() {
    if (!deleting) return;
    setConfirming(true);
    const result = await deleteExpense(deleting.id);
    setConfirming(false);
    setDeleting(null);
    if (!result.ok) {
      toast({ message: result.error, tone: "error" });
      return;
    }
    router.refresh();
    toast({
      message: "Gasto excluído.",
      actionLabel: "Desfazer",
      onAction: () => {
        void undoDeleteExpense(deleting.id).then((undo) => {
          if (undo.ok) {
            router.refresh();
            toast({ message: "Exclusão desfeita.", tone: "success" });
          }
        });
      },
    });
  }

  function openNew() {
    setEditing(null);
    setFormOpen(true);
  }

  return (
    <>
      <div className="card mb-5 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]" aria-hidden />
            <Input
              aria-label="Buscar lançamentos"
              placeholder="Buscar..."
              className="pl-11"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="filter-category" className="sr-only">Filtrar por categoria</Label>
            <Select id="filter-category" value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">Todas as categorias</option>
              {categories.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="filter-type" className="sr-only">Filtrar por tipo</Label>
            <Select id="filter-type" value={type} onChange={(event) => setType(event.target.value)}>
              <option value="">Todos os tipos</option>
              <option value="FIXO">Fixo</option>
              <option value="VARIAVEL">Variável</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="filter-person" className="sr-only">Filtrar por pessoa</Label>
            <Select id="filter-person" value={person} onChange={(event) => setPerson(event.target.value)}>
              <option value="">Todas as pessoas</option>
              {people.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </Select>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-[var(--line)] pt-3 text-[12px] text-[var(--muted)]">
          <span>{filtered.length} lançamento{filtered.length === 1 ? "" : "s"}</span>
          <span className="tabular font-semibold text-[var(--fg)]">Total: {formatBRL(totalFiltered)}</span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={ReceiptText}
            title="Nenhum gasto encontrado"
            description="Ajuste os filtros ou lance um novo gasto para começar."
            action={canAdd ? <Button onClick={openNew}><Plus size={16} /> Novo gasto</Button> : undefined}
          />
        </div>
      ) : (
        <div className="card divide-y divide-[var(--line)] overflow-hidden">
          <AnimatePresence initial={false}>
            {filtered.map((row) => {
              const date = fromDateInput(row.date);
              return (
                <motion.div
                  key={row.rowKey}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.18 }}
                  className="flex items-center gap-3 px-4 py-3.5 sm:px-5"
                >
                  <span
                    className="grid size-11 shrink-0 place-items-center rounded-2xl"
                    style={{ background: `${row.categoryColor}1f`, color: row.categoryColor }}
                  >
                    <CategoryIcon name={row.categoryIcon} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-[14px] font-semibold">{row.description}</p>
                      {row.scope === "COMPARTILHADO" ? <Badge tone="accent">Compartilhado</Badge> : null}
                      {row.paymentMethod === "CREDITO" ? <Badge tone="warning">Crédito</Badge> : null}
                      {row.virtual ? <Badge>Previsto</Badge> : null}
                    </div>
                    <p className="mt-0.5 truncate text-[12px] text-[var(--muted)]">
                      {date ? formatDateBR(date) : row.date} · {row.categoryName} · {row.personName}
                      {row.installments ? ` · ${row.installments}` : ""}
                      {isVoucherPayment(row.paymentMethod) ? ` · ${paymentMethodLabels[row.paymentMethod]}` : ""}
                    </p>
                  </div>
                  <p className="shrink-0 text-[14px] font-semibold tabular">{formatBRL(row.amountCents)}</p>
                  {row.canEdit ? (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Editar ${row.description}`}
                        onClick={() => {
                          setEditing(row);
                          setFormOpen(true);
                        }}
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
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {canAdd ? (
        <button
          type="button"
          onClick={openNew}
          aria-label="Adicionar gasto"
          className="glass fixed bottom-[calc(env(safe-area-inset-bottom)+84px)] right-5 z-30 grid size-14 place-items-center rounded-full border border-[var(--line)] bg-[var(--accent)] text-white shadow-xl transition-transform active:scale-95 lg:bottom-8 lg:right-9"
        >
          <Plus size={24} aria-hidden />
        </button>
      ) : null}

      <ExpenseForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        expense={editing}
        categories={categories}
        month={month}
      />

      <Sheet
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Excluir gasto?"
        description={deleting ? `“${deleting.description}” será movido para a lixeira.` : undefined}
        footer={
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setDeleting(null)}>Cancelar</Button>
            <Button variant="danger" className="flex-1" loading={confirming} onClick={confirmDelete}>Excluir</Button>
          </div>
        }
      >
        <p className="text-[14px] leading-relaxed text-[var(--muted)]">
          Você poderá desfazer essa exclusão pelo aviso que aparecerá logo em seguida.
        </p>
      </Sheet>
    </>
  );
}
