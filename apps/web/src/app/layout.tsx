import type { Metadata } from "next";
import { MindForgeBackground } from "@/components/MindForgeBackground";
import "./globals.css";

export const metadata: Metadata = {
  title: "MindForge — Daily Cognitive Training",
  description:
    "Build a calm 90-day cognitive-training habit with daily Sudoku, spatial memory, word memory, and colour reconstruction exercises.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#060612] text-[#F8FAFC] antialiased selection:bg-[#8B5CF6]/30 selection:text-white">
        <MindForgeBackground />
        <div className="relative min-h-screen">{children}</div>
      </body>
    </html>
  );
}
