"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Link2,
  Globe,
  ArrowRight,
  AlertCircle,
  Loader2,
  ChevronDown,
} from "lucide-react";
import { SERVERS } from "@/lib/mockData";
import { parseMatchInput } from "@/lib/formatters";
import type { ServerRegion } from "@/types/match";

type SearchTab = "player" | "matchLink";

interface SearchCardProps {
  onPlayerSearch: (params: { region: ServerRegion; riotId: string }) => void;
  isSearching?: boolean;
  apiError?: string | null;
  onClearApiError?: () => void;
}

const SAMPLE_RIOT_IDS: { riotId: string; region: ServerRegion }[] = [
  { riotId: "DOBRO VECER#TR68", region: "TR1" },
  { riotId: "KaranlıkOk#TR1", region: "TR1" },
  { riotId: "GeceAvcısı#EUW1", region: "EUW1" },
];

const SAMPLE_MATCH_INPUTS = [
  { label: "TR1_1584920311", value: "TR1_1584920311" },
  {
    label: "LeagueOfGraphs Örnek Link",
    value: "https://www.leagueofgraphs.com/match/tr/1584920311",
  },
];

function normalizeRiotIdInput(raw: string, region: ServerRegion): string {
  const trimmed = raw.trim();
  const hashIndex = trimmed.lastIndexOf("#");
  if (hashIndex > 0 && hashIndex < trimmed.length - 1) {
    const gameName = trimmed.slice(0, hashIndex).trim();
    const tagLine = trimmed.slice(hashIndex + 1).trim();
    return `${gameName}#${tagLine}`;
  }
  return `${trimmed}#${region}`;
}

export function SearchCard({
  onPlayerSearch,
  isSearching = false,
  apiError = null,
  onClearApiError,
}: SearchCardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<SearchTab>("player");

  // Tab 1 state
  const [region, setRegion] = useState<ServerRegion>("TR1");
  const [riotId, setRiotId] = useState("");
  const [playerError, setPlayerError] = useState<string | null>(null);

  // Tab 2 state
  const [matchInput, setMatchInput] = useState("");
  const [matchError, setMatchError] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);

  const navTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (navTimeoutRef.current) {
        clearTimeout(navTimeoutRef.current);
      }
    };
  }, []);

  function handlePlayerSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = riotId.trim();
    if (!cleaned) {
      setPlayerError(
        "Lütfen bir Riot ID gir (örneğin: DOBRO VECER#TR68).",
      );
      return;
    }
    setPlayerError(null);
    onClearApiError?.();
    const normalizedId = normalizeRiotIdInput(cleaned, region);
    onPlayerSearch({ region, riotId: normalizedId });
  }

  function handleMatchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parseMatchInput(matchInput);
    if (!parsed) {
      setMatchError(
        "Geçerli bir Riot Match ID (örn: TR1_1584920311) veya desteklenen bir maç linki yapıştır.",
      );
      return;
    }
    setMatchError(null);
    setIsNavigating(true);
    router.push(`/match/${encodeURIComponent(parsed.matchId)}`);
    navTimeoutRef.current = setTimeout(() => {
      setIsNavigating(false);
    }, 1500);
  }

  const displayedPlayerError = playerError || apiError;

  return (
    <section
      aria-label="Oyuncu ve Maç Arama"
      className="hextech-gold-frame relative overflow-hidden rounded-2xl p-1"
    >
      {/* Top tab header */}
      <div
        role="tablist"
        aria-label="Arama Yöntemi"
        className="grid grid-cols-2 gap-1 rounded-t-xl bg-[#091428]/70 p-1.5"
      >
        <button
          id="tab-player-search"
          type="button"
          role="tab"
          aria-selected={activeTab === "player"}
          onClick={() => {
            setActiveTab("player");
            setMatchError(null);
          }}
          className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
            activeTab === "player"
              ? "border border-[#C89B3C]/45 bg-[#142540] text-[#F0E6D2] shadow-sm"
              : "border border-transparent text-[#8C9AB0] hover:bg-[#0F1D33]/70 hover:text-[#F0E6D2]"
          }`}
        >
          <Search
            className={`h-4 w-4 ${
              activeTab === "player" ? "text-[#C89B3C]" : "text-[#8C9AB0]"
            }`}
          />
          <span>Oyuncu Ara</span>
        </button>

        <button
          id="tab-match-link"
          type="button"
          role="tab"
          aria-selected={activeTab === "matchLink"}
          onClick={() => {
            setActiveTab("matchLink");
            setPlayerError(null);
          }}
          className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
            activeTab === "matchLink"
              ? "border border-[#C89B3C]/45 bg-[#142540] text-[#F0E6D2] shadow-sm"
              : "border border-transparent text-[#8C9AB0] hover:bg-[#0F1D33]/70 hover:text-[#F0E6D2]"
          }`}
        >
          <Link2
            className={`h-4 w-4 ${
              activeTab === "matchLink" ? "text-[#C89B3C]" : "text-[#8C9AB0]"
            }`}
          />
          <span>Maç Linki / ID Yapıştır</span>
        </button>
      </div>

      {/* Body */}
      <div className="rounded-b-xl bg-[#0F1D33]/90 p-5 sm:p-6">
        {activeTab === "player" ? (
          <form onSubmit={handlePlayerSubmit} noValidate className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              {/* Server selector */}
              <div className="sm:w-48">
                <label
                  htmlFor="region-select"
                  className="mb-1.5 block text-xs font-medium tracking-wide text-[#8C9AB0]"
                >
                  Sunucu
                </label>
                <div className="relative">
                  <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C89B3C]" />
                  <select
                    id="region-select"
                    value={region}
                    onChange={(e) => setRegion(e.target.value as ServerRegion)}
                    className="h-12 w-full appearance-none rounded-xl border border-[#1E2D44] bg-[#091428] pl-9 pr-9 text-sm font-semibold text-[#F0E6D2] transition-colors focus:border-[#C89B3C] focus:outline-none focus:ring-2 focus:ring-[#C89B3C]/25 cursor-pointer"
                  >
                    {SERVERS.map((srv) => (
                      <option key={srv.code} value={srv.code}>
                        {srv.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C9AB0]" />
                </div>
              </div>

              {/* Riot ID input */}
              <div className="flex-1">
                <label
                  htmlFor="riot-id-input"
                  className="mb-1.5 block text-xs font-medium tracking-wide text-[#8C9AB0]"
                >
                  Riot ID
                </label>
                <input
                  id="riot-id-input"
                  type="text"
                  value={riotId}
                  onChange={(e) => {
                    setRiotId(e.target.value);
                    if (playerError) setPlayerError(null);
                    if (apiError) onClearApiError?.();
                  }}
                  placeholder="Örn: OyuncuAdı#TR1"
                  className="h-12 w-full rounded-xl border border-[#1E2D44] bg-[#091428] px-4 text-sm text-[#F0E6D2] placeholder-[#607089] transition-colors focus:border-[#C89B3C] focus:outline-none focus:ring-2 focus:ring-[#C89B3C]/25"
                />
              </div>

              {/* Submit */}
              <div className="flex items-end">
                <button
                  id="fetch-matches-btn"
                  type="submit"
                  disabled={isSearching}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#C89B3C] px-6 text-sm font-bold text-[#091428] shadow-md transition-all hover:bg-[#DFB75A] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto cursor-pointer"
                >
                  {isSearching ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Riot API Sorgulanıyor...</span>
                    </>
                  ) : (
                    <>
                      <span>Maçları Getir</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </div>

            {displayedPlayerError && (
              <div
                id="player-api-error"
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-[#E84057]/40 bg-[#E84057]/12 px-3.5 py-2.5 text-xs leading-relaxed font-medium text-[#F599A6]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E84057]" />
                <span>{displayedPlayerError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[#8C9AB0]">
              <span>Hızlı dene:</span>
              {SAMPLE_RIOT_IDS.map((sample) => (
                <button
                  key={sample.riotId}
                  type="button"
                  onClick={() => {
                    setRegion(sample.region);
                    setRiotId(sample.riotId);
                    setPlayerError(null);
                    onClearApiError?.();
                    onPlayerSearch(sample);
                  }}
                  className="rounded-md border border-[#1E2D44] bg-[#091428]/80 px-2.5 py-1 font-mono text-[11px] text-[#F0E6D2] transition-colors hover:border-[#C89B3C]/60 hover:text-[#DFB75A] cursor-pointer"
                >
                  {sample.riotId}
                </button>
              ))}
            </div>
          </form>
        ) : (
          <form onSubmit={handleMatchSubmit} noValidate className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex-1">
                <label
                  htmlFor="match-link-input"
                  className="mb-1.5 block text-xs font-medium tracking-wide text-[#8C9AB0]"
                >
                  Maç Bağlantısı veya Riot Match ID
                </label>
                <input
                  id="match-link-input"
                  type="text"
                  value={matchInput}
                  onChange={(e) => {
                    setMatchInput(e.target.value);
                    if (matchError) setMatchError(null);
                  }}
                  placeholder="LeagueOfGraphs, DeepLoL linki veya TR1_1234567890 maç ID'si yapıştır"
                  className="h-12 w-full rounded-xl border border-[#1E2D44] bg-[#091428] px-4 text-sm text-[#F0E6D2] placeholder-[#607089] transition-colors focus:border-[#C89B3C] focus:outline-none focus:ring-2 focus:ring-[#C89B3C]/25"
                />
              </div>

              <div className="flex items-end">
                <button
                  id="analyze-match-btn"
                  type="submit"
                  disabled={isNavigating}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#C89B3C] px-6 text-sm font-bold text-[#091428] shadow-md transition-all hover:bg-[#DFB75A] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto cursor-pointer"
                >
                  {isNavigating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Açılıyor...</span>
                    </>
                  ) : (
                    <>
                      <span>Maçı Analiz Et</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#8C9AB0]">
              Desteklenenler: leagueofgraphs.com, deeplol.gg, dpm.lol maç
              linkleri veya doğrudan Riot Match ID.
            </p>

            {matchError && (
              <p
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-[#E84057]/35 bg-[#E84057]/10 px-3 py-2 text-xs font-medium text-[#F599A6]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-[#E84057]" />
                <span>{matchError}</span>
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[#8C9AB0]">
              <span>Örnek yapıştır:</span>
              {SAMPLE_MATCH_INPUTS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => {
                    setMatchInput(sample.value);
                    setMatchError(null);
                  }}
                  className="rounded-md border border-[#1E2D44] bg-[#091428]/80 px-2.5 py-1 font-mono text-[11px] text-[#F0E6D2] transition-colors hover:border-[#C89B3C]/60 hover:text-[#DFB75A] cursor-pointer"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
