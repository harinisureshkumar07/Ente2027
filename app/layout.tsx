import type { Metadata } from "next";
import { Geist, Geist_Mono, Shrikhand } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const shrikhand = Shrikhand({
  weight: "400",
  variable: "--font-shrikhand",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Ente 2027 — Digital Diary",
  description:
    "Your little universe, your memories, your 2027. Digital diary powered by Next.js and Supabase.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${shrikhand.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FDF5E2] text-[#682412]">
        {children}
      </body>
    </html>
  );
}
