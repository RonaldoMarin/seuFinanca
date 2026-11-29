import type { ReactNode } from "react";
import { AppShell } from "@/components/features/app-shell";
import { getHouseholdContext } from "@/lib/data";

export default async function PrivateLayout({ children }: { children: ReactNode }) {
  const context = await getHouseholdContext();
  const self = context.persons.find((person) => person.isSelf) ?? context.first;
  const partner = context.persons.find((person) => !person.isSelf) ?? context.second;
  const partnerShort = partner.name.split(" ")[0] ?? "outra pessoa";

  return (
    <AppShell
      userName={context.user.name ?? self.name}
      partnerName={`Casal com ${partner.name}`}
      partnerShort={partnerShort}
    >
      {children}
    </AppShell>
  );
}
