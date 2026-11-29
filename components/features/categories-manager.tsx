"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createCategory, deleteCategory, toggleCategoryEssential } from "@/app/actions/settings";
import { CategoryIcon } from "@/components/features/category-icon";
import { useToast } from "@/components/providers/toast-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

type Category = { id: string; name: string; icon: string; color: string; essential: boolean };

export function CategoriesManager({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();

  function add() {
    if (!name.trim()) return;
    const formData = new FormData();
    formData.set("name", name);
    startTransition(async () => {
      const result = await createCategory(formData);
      if (result.ok) {
        setName("");
        toast({ message: "Categoria criada.", tone: "success" });
        router.refresh();
      } else {
        toast({ message: result.error, tone: "error" });
      }
    });
  }

  function toggle(category: Category) {
    startTransition(async () => {
      const result = await toggleCategoryEssential(category.id, !category.essential);
      if (result.ok) {
        router.refresh();
      } else {
        toast({ message: result.error, tone: "error" });
      }
    });
  }

  function remove(category: Category) {
    startTransition(async () => {
      const result = await deleteCategory(category.id);
      if (result.ok) {
        toast({ message: "Categoria removida.", tone: "success" });
        router.refresh();
      } else {
        toast({ message: result.error, tone: "error" });
      }
    });
  }

  return (
    <Card className="p-6 sm:p-7">
      <CardHeader title="Categorias" subtitle="Essenciais entram no cálculo da reserva" />
      <div className="mt-5 flex gap-2">
        <div className="flex-1">
          <Label htmlFor="new-category" className="sr-only">Nova categoria</Label>
          <Input id="new-category" placeholder="Nome da nova categoria" value={name} maxLength={40} onChange={(event) => setName(event.target.value)} />
        </div>
        <Button onClick={add} disabled={pending || !name.trim()}><Plus size={16} /> Adicionar</Button>
      </div>
      <ul className="mt-5 grid gap-2 sm:grid-cols-2">
        {categories.map((category) => (
          <li key={category.id} className="card-soft flex items-center gap-3 p-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl" style={{ background: `${category.color}1f`, color: category.color }}>
              <CategoryIcon name={category.icon} size={17} />
            </span>
            <button
              type="button"
              onClick={() => toggle(category)}
              className="min-w-0 flex-1 text-left"
              aria-label={`Alternar categoria essencial ${category.name}`}
            >
              <span className="block truncate text-[13px] font-semibold">{category.name}</span>
              <span className="mt-0.5 block">
                <Badge tone={category.essential ? "success" : "neutral"}>{category.essential ? "Essencial" : "Desejo"}</Badge>
              </span>
            </button>
            <button
              type="button"
              onClick={() => remove(category)}
              aria-label={`Excluir categoria ${category.name}`}
              className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--red)]/10 hover:text-[var(--red)]"
            >
              <Trash2 size={15} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
