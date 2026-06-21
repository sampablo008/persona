import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Nav } from "@/components/Nav";
import { ToastProvider } from "@/components/Toast";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Persona — WhatsApp AI Replies",
  description: "WhatsApp inbox with persona-powered AI reply suggestions",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="flex min-h-dvh flex-col bg-zinc-50 font-sans text-zinc-900 antialiased dark:bg-zinc-950 dark:text-zinc-50">
        <ToastProvider>
          <Nav />
          <main className="mx-auto flex w-full max-w-6xl min-h-0 flex-1 flex-col px-4 py-6 md:py-8">
            {children}
          </main>
        </ToastProvider>
      </body>
    </html>
  );
}
