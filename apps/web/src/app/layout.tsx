import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MindForge — Daily Cognitive Training",
  description: "A calm 90-day personal cognitive-training routine.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">
        <main className="mx-auto max-w-3xl px-4 py-10">{children}</main>
      </body>
    </html>
  );
}
