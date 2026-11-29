import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { LayoutModeProvider } from "@/components/providers/layout-mode-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ToastProvider } from "@/components/providers/toast-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "seuFinança", template: "%s · seuFinança" },
  description: "Finanças pessoais simples para o casal: entradas, gastos, metas e previsões.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "seuFinança" },
  icons: { icon: "/icon.svg", apple: "/apple-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0e" },
  ],
};

const initialAppearanceScript = `
(function () {
  try {
    var root = document.documentElement;
    var storedTheme = window.localStorage.getItem('theme');
    var systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var dark = storedTheme === 'dark' || (storedTheme !== 'light' && systemDark);
    root.classList.toggle('dark', dark);
    root.style.colorScheme = dark ? 'dark' : 'light';
    var mode = window.localStorage.getItem('seufinanca-layout-mode');
    root.classList.toggle('layout-special', mode === 'special');
  } catch (error) {}
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initialAppearanceScript }} />
      </head>
      {/* Extensões de navegador podem injetar atributos no <body> antes da hidratação. */}
      <body suppressHydrationWarning>
        <ThemeProvider>
          <LayoutModeProvider>
            <ToastProvider>{children}</ToastProvider>
          </LayoutModeProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
