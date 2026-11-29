/** Normalização única de e-mail: sem espaços e em minúsculas. */
export function normalizeEmail(value: string | null | undefined): string {
  return (value ?? "").trim().toLocaleLowerCase("pt-BR");
}

/** Lista de e-mails autorizados, vinda somente de ALLOWED_EMAILS (server-side). */
export function parseAllowedEmails(raw: string | undefined = process.env.ALLOWED_EMAILS): string[] {
  if (!raw) return [];
  const emails = raw
    .split(",")
    .map((part) => normalizeEmail(part))
    .filter((email) => email.includes("@"));
  return [...new Set(emails)];
}

export function isEmailAllowed(value: string | null | undefined): boolean {
  const email = normalizeEmail(value);
  if (!email) return false;
  return parseAllowedEmails().includes(email);
}

/** Primeiro e-mail da configuração; referência para o percentual de divisão. */
export function primaryAllowedEmail(): string | null {
  return parseAllowedEmails()[0] ?? null;
}

export function isPrimaryEmail(value: string | null | undefined): boolean {
  const primary = primaryAllowedEmail();
  return primary !== null && normalizeEmail(value) === primary;
}
