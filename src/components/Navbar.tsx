import Link from "next/link";
import { Shield, Sparkles, Database } from "lucide-react";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#1E2D44]/90 bg-[#091428]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          id="nav-home-link"
          href="/"
          className="group flex items-center gap-3 rounded-lg py-1 pr-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C89B3C]"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#C89B3C]/45 bg-[#0F1D33] text-[#C89B3C] shadow-inner transition-colors group-hover:border-[#C89B3C] group-hover:bg-[#142540]">
            <Shield className="h-4 w-4" strokeWidth={2.2} />
            <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#0AC8B9] ring-2 ring-[#091428]" />
          </span>
          <div className="flex flex-col">
            <span className="font-[family-name:var(--font-display)] text-sm font-bold tracking-tight text-[#F0E6D2] sm:text-base">
              LoL Maç Analizörü
            </span>
            <span className="hidden text-[11px] font-medium tracking-wide text-[#8C9AB0] sm:block">
              Hextech Maç Sonrası Zekası
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <div
            className="hidden items-center gap-1.5 rounded-full border border-[#1E2D44] bg-[#0F1D33]/90 px-3 py-1 text-xs font-medium text-[#8C9AB0] md:flex"
            title="Canlı Riot API aramaları ve yerleşik örnek maçlar desteklenir."
          >
            <Database className="h-3.5 w-3.5 text-[#0AC8B9]" />
            <span>Riot API + Örnek Veri</span>
          </div>

          <Link
            id="nav-sample-match-link"
            href="/match/TR1_1584920311"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C89B3C]/40 bg-[#0F1D33] px-3 py-1.5 text-xs font-semibold text-[#F0E6D2] transition-all hover:border-[#C89B3C] hover:bg-[#142540] hover:text-[#DFB75A] sm:text-sm"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#C89B3C]" />
            <span>Örnek Maç</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
