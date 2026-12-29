import type { Metadata } from "next";
import {
  Afacad_Flux,
  Aladin,
  Amaranth,
  Amatic_SC,
  Bagel_Fat_One,
  Belanosima,
  Boldonse,
} from "next/font/google";
import "./globals.css";
import { DiaryProvider } from "@/src/lib/diary-store";
import { VercelAnalyticsGate } from "@/src/components/analytics/VercelAnalyticsGate";
import { VisitorTracker } from "@/src/components/analytics/VisitorTracker";

const afacadFlux = Afacad_Flux({
  subsets: ["latin"],
  variable: "--font-afacad",
  display: "swap",
});

const aladin = Aladin({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-aladin",
  display: "swap",
});

const bagelFatOne = Bagel_Fat_One({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bagel",
  display: "swap",
});

const boldonse = Boldonse({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-boldonse",
  display: "swap",
});

const amaranth = Amaranth({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-amaranth",
  display: "swap",
});

const amaticSC = Amatic_SC({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-amatic",
  display: "swap",
});

const belanosima = Belanosima({
  weight: ["400", "600", "700"],
  subsets: ["latin"],
  variable: "--font-belanosima",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ENTE '27 — Your Little Universe Digital Diary",
  description:
    "Ente 2027 Digital Diary: warm print-inspired memory journal for your 2027 chapters, moodboards, monthly timeline, and personal vault.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={[
        afacadFlux.variable,
        aladin.variable,
        bagelFatOne.variable,
        boldonse.variable,
        amaranth.variable,
        amaticSC.variable,
        belanosima.variable,
        "h-full antialiased",
      ].join(" ")}
    >
      <body className="min-h-full flex flex-col bg-[var(--ente-canvas)] text-[var(--ente-ink)] font-sans selection:bg-[var(--ente-mustard)] selection:text-[var(--ente-ink)]">
        <DiaryProvider>
          {children}
          <VisitorTracker />
        </DiaryProvider>
        <VercelAnalyticsGate />
      </body>
    </html>
  );
}
