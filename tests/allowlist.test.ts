import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  isEmailAllowed,
  isPrimaryEmail,
  normalizeEmail,
  parseAllowedEmails,
  primaryAllowedEmail,
} from "@/lib/allowlist";

describe("allowlist", () => {
  beforeEach(() => {
    vi.stubEnv("ALLOWED_EMAILS", " Marinhoronaldo02@Gmail.com , hosanaemanuelly2003@gmail.com ,marinhoronaldo02@gmail.com ");
  });

  it("normaliza e-mail com trim e caixa", () => {
    expect(normalizeEmail("  MARIA@Example.COM  ")).toBe("maria@example.com");
    expect(normalizeEmail(null)).toBe("");
  });

  it("remove duplicados e inválidos ao interpretar a configuração", () => {
    expect(parseAllowedEmails()).toEqual([
      "marinhoronaldo02@gmail.com",
      "hosanaemanuelly2003@gmail.com",
    ]);
    vi.stubEnv("ALLOWED_EMAILS", "invalido, foo@bar.com");
    expect(parseAllowedEmails()).toEqual(["foo@bar.com"]);
    vi.stubEnv("ALLOWED_EMAILS", undefined);
    expect(parseAllowedEmails()).toEqual([]);
  });

  it("aceita e-mails permitidos de forma case-insensitive e com espaços", () => {
    expect(isEmailAllowed(" MARINHORONALDO02@GMAIL.COM ")).toBe(true);
    expect(isEmailAllowed("hosanaemanuelly2003@gmail.com")).toBe(true);
  });

  it("nega e-mails fora da lista e valores vazios", () => {
    expect(isEmailAllowed("outro@gmail.com")).toBe(false);
    expect(isEmailAllowed("")).toBe(false);
    expect(isEmailAllowed(null)).toBe(false);
  });

  it("identifica o primeiro e-mail como referência da divisão", () => {
    expect(primaryAllowedEmail()).toBe("marinhoronaldo02@gmail.com");
    expect(isPrimaryEmail(" marinhoronaldo02@gmail.com ")).toBe(true);
    expect(isPrimaryEmail("hosanaemanuelly2003@gmail.com")).toBe(false);
  });
});
