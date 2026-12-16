"use client";

import { useState } from "react";
import { Swords, Clock, Info } from "lucide-react";
import { ChampionAvatar } from "@/components/ChampionAvatar";
import { formatGoldShort, formatNumberTr } from "@/lib/formatters";
import type { MatchTimelineSummary } from "@/types/match";

interface LaneMatchupCardProps {
  timeline: MatchTimelineSummary | null;
}

export function LaneMatchupCard({ timeline }: LaneMatchupCardProps) {
  const has15MinData = Boolean(
    timeline?.laneMatchups.some(
      (m) => m.blue.goldAt15 !== null && m.red.goldAt15 !== null,
    ),
  );
  const has10MinData = Boolean(
    timeline?.laneMatchups.some(
      (m) => m.blue.goldAt10 !== null && m.red.goldAt10 !== null,
    ),
  );

  const [selectedMinute, setSelectedMinute] = useState<10 | 15>(
    has15MinData ? 15 : 10,
  );

  const activeMinute: 10 | 15 =
    selectedMinute === 15 && !has15MinData ? 10 : selectedMinute;

  return (
    <section
      aria-labelledby="lane-matchup-heading"
      className="hextech-card rounded-2xl p-5 sm:p-6"
    >
      {/* Header + 10/15 min toggle */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C89B3C]/45 bg-[#091428] text-[#C89B3C]">
            <Swords className="h-4 w-4" />
          </span>
          <div>
            <h3
              id="lane-matchup-heading"
              className="font-[family-name:var(--font-display)] text-base font-extrabold text-[#F0E6D2] sm:text-lg"
            >
              Erken Oyun &amp; Koridor Eşleşmesi
            </h3>
            <p className="text-xs text-[#8C9AB0]">
              Mavi ve Kırmızı takım oyuncularının erken oyun altın, CS ve seviye
              kıyaslaması.
            </p>
          </div>
        </div>

        {timeline?.hasStandardLanes && has10MinData && (
          <div
            role="group"
            aria-label="Karşılaştırma Dakikası"
            className="inline-flex self-start rounded-xl border border-[#1E2D44] bg-[#091428]/90 p-1 sm:self-auto"
          >
            <button
              id="lane-toggle-10"
              type="button"
              onClick={() => setSelectedMinute(10)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                activeMinute === 10
                  ? "border border-[#C89B3C]/45 bg-[#142540] text-[#DFB75A] shadow-sm"
                  : "border border-transparent text-[#8C9AB0] hover:text-[#F0E6D2]"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>10. Dakika</span>
            </button>

            <button
              id="lane-toggle-15"
              type="button"
              disabled={!has15MinData}
              onClick={() => setSelectedMinute(15)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                !has15MinData
                  ? "cursor-not-allowed text-[#4A5A75] opacity-55"
                  : activeMinute === 15
                    ? "border border-[#C89B3C]/45 bg-[#142540] text-[#DFB75A] shadow-sm cursor-pointer"
                    : "border border-transparent text-[#8C9AB0] hover:text-[#F0E6D2] cursor-pointer"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>15. Dakika</span>
            </button>
          </div>
        )}
      </div>

      {/* Empty / Non-standard mode notice */}
      {!timeline ? (
        <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-[#1E2D44] bg-[#091428]/70 px-4 py-3 text-xs text-[#8C9AB0] sm:text-sm">
          <Info className="h-4 w-4 shrink-0 text-[#C89B3C]" />
          <span>
            Bu maç için koridor zaman çizelgesi verisi bulunamadı.
          </span>
        </div>
      ) : !timeline.hasStandardLanes ? (
        <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-[#1E2D44] bg-[#091428]/70 px-4 py-3 text-xs text-[#8C9AB0] sm:text-sm">
          <Info className="h-4 w-4 shrink-0 text-[#C89B3C]" />
          <span>
            ARAM veya özel oyun modlarında koridor eşleşmesi hesaplanmaz.
          </span>
        </div>
      ) : !has10MinData ? (
        <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-[#1E2D44] bg-[#091428]/70 px-4 py-3 text-xs text-[#8C9AB0] sm:text-sm">
          <Info className="h-4 w-4 shrink-0 text-[#C89B3C]" />
          <span>
            Maç 10 dakikadan kısa sürdüğü için erken oyun koridor kıyaslaması
            oluşturulamadı.
          </span>
        </div>
      ) : (
        <div className="mt-5 space-y-2.5">
          {timeline.laneMatchups.map((row) => {
            const blueGold =
              activeMinute === 15 ? row.blue.goldAt15 : row.blue.goldAt10;
            const blueCs =
              activeMinute === 15 ? row.blue.csAt15 : row.blue.csAt10;
            const blueLvl =
              activeMinute === 15 ? row.blue.levelAt15 : row.blue.levelAt10;

            const redGold =
              activeMinute === 15 ? row.red.goldAt15 : row.red.goldAt10;
            const redCs =
              activeMinute === 15 ? row.red.csAt15 : row.red.csAt10;
            const redLvl =
              activeMinute === 15 ? row.red.levelAt15 : row.red.levelAt10;

            const goldDiff =
              activeMinute === 15 ? row.goldDiffAt15 : row.goldDiffAt10;
            const csDiff =
              activeMinute === 15 ? row.csDiffAt15 : row.csDiffAt10;

            const absGold = goldDiff !== null ? Math.abs(goldDiff) : 0;
            const absCs = csDiff !== null ? Math.abs(csDiff) : 0;
            const barPercent = Math.min(100, Math.round((absGold / 2000) * 100));

            const goldBadgeClass =
              goldDiff === null || goldDiff === 0
                ? "border-[#1E2D44] bg-[#091428] text-[#8C9AB0]"
                : goldDiff > 0
                  ? "border-[#0AC8B9]/40 bg-[#0AC8B9]/12 text-[#0AC8B9]"
                  : "border-[#E84057]/40 bg-[#E84057]/12 text-[#F599A6]";

            const csBadgeClass =
              csDiff === null || csDiff === 0
                ? "border-[#1E2D44] bg-[#091428] text-[#8C9AB0]"
                : csDiff > 0
                  ? "border-[#0AC8B9]/35 bg-[#0AC8B9]/10 text-[#0AC8B9]"
                  : "border-[#E84057]/35 bg-[#E84057]/10 text-[#F599A6]";

            return (
              <div
                key={row.role}
                className="grid grid-cols-1 items-center gap-3 rounded-xl border border-[#1E2D44]/85 bg-[#091428]/70 px-3.5 py-3 transition-colors hover:border-[#2B4063] md:grid-cols-[1fr_minmax(190px,230px)_1fr] md:gap-4"
              >
                {/* Left: Blue Player */}
                <div className="flex min-w-0 items-center gap-3">
                  <ChampionAvatar
                    championName={row.blue.championName}
                    championDisplayName={row.blue.championName}
                    iconUrl={row.blue.championIcon}
                    role={row.role}
                    size="sm"
                    highlight={goldDiff !== null && goldDiff > 0}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-bold text-[#F0E6D2]">
                        {row.blue.playerName.split("#")[0]}
                      </span>
                      <span className="text-[11px] font-medium text-[#0AC8B9]">
                        {row.blue.championName}
                      </span>
                    </div>
                    <div className="tabular-nums mt-0.5 font-mono text-xs text-[#8C9AB0]">
                      <strong className="text-[#DFB75A]">
                        {blueGold !== null ? formatGoldShort(blueGold) : "—"}
                      </strong>{" "}
                      • {blueCs ?? "—"} CS • Sv.{blueLvl ?? "—"}
                    </div>
                  </div>
                </div>

                {/* Center: Role label, two-sided bar & diff badges */}
                <div className="flex flex-col items-center justify-center gap-1.5 border-y border-[#1E2D44]/70 py-2 md:border-y-0 md:py-0">
                  <span className="rounded border border-[#C89B3C]/35 bg-[#0F1D33] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-[#DFB75A]">
                    {row.roleLabel}
                  </span>

                  {/* Two-sided center-split advantage bar */}
                  <div className="grid h-2 w-full max-w-[190px] grid-cols-2 overflow-hidden rounded-full bg-[#142540]">
                    <div className="flex justify-end border-r border-[#091428]">
                      {goldDiff !== null && goldDiff > 0 && (
                        <div
                          className="h-full rounded-l-full bg-[#0AC8B9]"
                          style={{ width: `${Math.max(12, barPercent)}%` }}
                        />
                      )}
                    </div>
                    <div className="flex justify-start">
                      {goldDiff !== null && goldDiff < 0 && (
                        <div
                          className="h-full rounded-r-full bg-[#E84057]"
                          style={{ width: `${Math.max(12, barPercent)}%` }}
                        />
                      )}
                    </div>
                  </div>

                  {/* Net Diff Badges */}
                  <div className="tabular-nums flex flex-wrap items-center justify-center gap-1.5 font-mono text-[11px] font-bold">
                    <span
                      className={`rounded border px-1.5 py-0.5 ${goldBadgeClass}`}
                    >
                      {goldDiff === null || goldDiff === 0
                        ? "Eşit Altın"
                        : `${goldDiff > 0 ? "Mavi" : "Kırmızı"} +${formatNumberTr(absGold)} Altın`}
                    </span>
                    <span
                      className={`rounded border px-1.5 py-0.5 ${csBadgeClass}`}
                    >
                      {csDiff === null || csDiff === 0
                        ? "0 CS"
                        : `+${absCs} CS`}
                    </span>
                  </div>
                </div>

                {/* Right: Red Player */}
                <div className="flex min-w-0 items-center justify-between gap-3 md:flex-row-reverse md:justify-start">
                  <ChampionAvatar
                    championName={row.red.championName}
                    championDisplayName={row.red.championName}
                    iconUrl={row.red.championIcon}
                    role={row.role}
                    size="sm"
                    highlight={goldDiff !== null && goldDiff < 0}
                  />
                  <div className="min-w-0 flex-1 md:text-right">
                    <div className="flex items-center gap-1.5 md:justify-end">
                      <span className="text-[11px] font-medium text-[#F599A6]">
                        {row.red.championName}
                      </span>
                      <span className="truncate text-sm font-bold text-[#F0E6D2]">
                        {row.red.playerName.split("#")[0]}
                      </span>
                    </div>
                    <div className="tabular-nums mt-0.5 font-mono text-xs text-[#8C9AB0]">
                      <strong className="text-[#DFB75A]">
                        {redGold !== null ? formatGoldShort(redGold) : "—"}
                      </strong>{" "}
                      • {redCs ?? "—"} CS • Sv.{redLvl ?? "—"}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
