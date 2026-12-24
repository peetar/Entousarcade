import type { Metadata } from "next";
import "./globals.css";
import { ArcadeProvider } from "@/context/ArcadeContext";
import { Navbar } from "@/components/Navbar";
import { AuthModal } from "@/components/AuthModal";
import { SettingsModal } from "@/components/SettingsModal";
import { EduSideAds } from "@/components/EduSideAds";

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
          <div className="mx-auto flex max-w-[1680px] items-start justify-center gap-5 px-4 py-6 sm:py-8">
            <EduSideAds side="left" />
            <main className="min-w-0 flex-1 max-w-7xl">{children}</main>
            <EduSideAds side="right" />
          </div>
          <AuthModal />
          <SettingsModal />
        </ArcadeProvider>
      </body>
    </html>
  );
}
