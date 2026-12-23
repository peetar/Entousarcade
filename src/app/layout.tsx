import type { Metadata } from "next";
import "./globals.css";
import { ArcadeProvider } from "@/context/ArcadeContext";
import { Navbar } from "@/components/Navbar";
import { AuthModal } from "@/components/AuthModal";
import { SettingsModal } from "@/components/SettingsModal";

export const metadata: Metadata = {
  title: "Entous Arcade — ELA & Social Studies Educational Games",
  description:
    "Answer custom ELA & Social Studies questions to take turns in Scrollbound, Chess, Go Fish, Hearts, and Backgammon. Earn Tryck Points and unlock cosmetics!",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark bg-[#130b2e]">
      <body className="min-h-screen bg-[#130b2e] text-slate-100 antialiased selection:bg-indigo-500/40 selection:text-white">
        <ArcadeProvider>
          <Navbar />
          <main className="mx-auto max-w-7xl px-4 py-6 sm:py-8">{children}</main>
          <AuthModal />
          <SettingsModal />
        </ArcadeProvider>
      </body>
    </html>
  );
}
