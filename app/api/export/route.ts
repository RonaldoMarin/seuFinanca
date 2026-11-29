import { getFinanceData } from "@/lib/data";
import { paymentMethodLabels } from "@/lib/finance";
import { centsToInput } from "@/lib/utils/money-input";
import { parseMonth, parseView } from "@/lib/utils/params";

function escapeCsv(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const view = parseView(url.searchParams.get("view") ?? undefined);
  const month = parseMonth(url.searchParams.get("month") ?? undefined);
  const data = await getFinanceData(view, month);

  const header = ["Data", "Descrição", "Categoria", "Tipo", "Escopo", "Pagamento", "Pessoa", "Valor"];
  const lines = data.expenseRows.map((row) =>
    [
      row.date,
      row.description,
      row.categoryName,
      row.type === "FIXO" ? "Fixo" : "Variável",
      row.scope === "COMPARTILHADO" ? "Compartilhado" : "Pessoal",
      paymentMethodLabels[row.paymentMethod],
      row.personName,
      centsToInput(row.amountCents),
    ]
      .map(escapeCsv)
      .join(";"),
  );

  const content = `\uFEFF${[header.map(escapeCsv).join(";"), ...lines].join("\r\n")}`;
  return new Response(content, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="seu-financa-${view}-${month}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
