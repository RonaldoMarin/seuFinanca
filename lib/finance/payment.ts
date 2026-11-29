import type { PaymentMethod } from "./types";

/** Rótulos únicos para formulário, lista, CSV e resumo. */
export const paymentMethodLabels: Record<PaymentMethod, string> = {
  DINHEIRO_LIVRE: "Débito",
  CREDITO: "Crédito",
  VALE_ALIMENTACAO: "Vale-alimentação",
  VALE_TRANSPORTE: "Vale-transporte",
};

/** Débito e crédito saem da renda livre; crédito é uma fatura futura. */
export function isFreePayment(method: PaymentMethod): boolean {
  return method === "DINHEIRO_LIVRE" || method === "CREDITO";
}

export function isCreditPayment(method: PaymentMethod): boolean {
  return method === "CREDITO";
}

export function isVoucherPayment(method: PaymentMethod): boolean {
  return method === "VALE_ALIMENTACAO" || method === "VALE_TRANSPORTE";
}
