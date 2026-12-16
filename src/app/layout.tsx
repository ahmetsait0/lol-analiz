import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "LoL Maç Analizörü | Yapay Zeka Destekli Maç Sonrası Analiz",
  description:
    "League of Legends maç verilerini incele, koridor performansını karşılaştır ve tek tıkla yapay zekaya maçı yorumlat.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="tr"
      className={`dark ${inter.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#091428] text-[#F0E6D2] selection:bg-[#C89B3C]/30 selection:text-[#F0E6D2]">
        <Navbar />
        <div className="flex-1">{children}</div>
        <footer className="border-t border-[#1E2D44]/80 bg-[#070F1F]/80 py-6 text-center text-xs text-[#8C9AB0]">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
            <p className="text-[#8C9AB0]">
              <span className="font-semibold text-[#C89B3C]">LoL Maç Analizörü</span> — Türkçe maç sonrası istatistik ve yapay zeka yorum platformu.
            </p>
            <p className="text-[11px] text-[#697891]">
              Riot Games tarafından desteklenmemektedir. Şu an önizleme amaçlı örnek (mock) veriler gösterilmektedir.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
