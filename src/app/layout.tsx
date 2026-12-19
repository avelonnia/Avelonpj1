import type { Metadata } from "next";
import { Plus_Jakarta_Sans, IBM_Plex_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { AppProvider } from "@/components/providers/AppProvider";
import { DemoStoreProvider } from "@/components/providers/DemoStoreProvider";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Avelonn · Suite Invoice, Recover & Pilot",
  description:
    "Facturation conforme FR / UE / US, relances automatisées et pilotage financier multi-devises pour l'Agence Avelonn.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${plusJakartaSans.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-surface-frame text-text-primary font-sans">
        <AppProvider>
          <DemoStoreProvider>
            {children}
            <Toaster
              position="top-right"
              richColors
              closeButton
              toastOptions={{
                className: "font-sans text-sm",
              }}
            />
          </DemoStoreProvider>
        </AppProvider>
      </body>
    </html>
  );
}
