import { describe, expect, it } from "vitest";
import { expensesForPartnerView } from "@/lib/finance";
import { expense } from "./helpers";

describe("expensesForPartnerView", () => {
  it("não duplica gasto compartilhado pago pela outra pessoa", () => {
    const shared = expense({ id: "shared", userId: "u2", scope: "COMPARTILHADO" });
    const personal = expense({ id: "personal", userId: "u2", scope: "PESSOAL" });

    const result = expensesForPartnerView([shared, personal], [shared]);
    const ids = result.map((item) => item.id);

    expect(ids).toEqual(["personal", "shared"]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("inclui compartilhados pagos pelas duas pessoas uma única vez", () => {
    const mine = expense({ id: "c1", userId: "u1", scope: "COMPARTILHADO" });
    const theirs = expense({ id: "c2", userId: "u2", scope: "COMPARTILHADO" });

    const result = expensesForPartnerView([theirs], [mine, theirs]);

    expect(result.map((item) => item.id)).toEqual(["c1", "c2"]);
  });
});
