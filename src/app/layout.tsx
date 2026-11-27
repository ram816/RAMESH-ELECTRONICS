import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/components/AppContext";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AiAssistantWidget } from "@/components/AiAssistantWidget";
import { AndroidAppInstallBanner } from "@/components/AndroidAppInstallBanner";
import { COMPANY_NAME } from "@/lib/config";

export const metadata: Metadata = {
  title: `${COMPANY_NAME} | Sales & Certified Appliance Repair`,
  description:
    "Multilingual home appliance sales and easy repair service with WhatsApp support in Ramdurg, Karnataka 591123 — RAMESH ELECTRONICS AND HOME APPLIANCES.",
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN">
      <body className="flex min-h-screen flex-col antialiased">
        <AppProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#FFDC43] focus:px-4 focus:py-2 focus:text-sm focus:font-extrabold focus:text-[#0B1F3A] focus:shadow-lg"
          >
            Skip to main content
          </a>
          <Header />
          <AndroidAppInstallBanner />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer />
          <AiAssistantWidget />
        </AppProvider>
      </body>
    </html>
  );
}
