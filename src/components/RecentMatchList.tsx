import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  Swords,
  Flame,
  RotateCcw,
  Radio,
} from "lucide-react";
import { ChampionAvatar } from "@/components/ChampionAvatar";
import {
  formatDuration,
  formatKdaRatio,
  getRoleLabelTr,
} from "@/lib/formatters";
import type { MatchSummary, ServerRegion } from "@/types/match";

interface RecentMatchListProps {
  matches: MatchSummary[];
  searchedPlayer: {
    riotId: string;
    region: ServerRegion;
    puuid?: string;
    isLive: boolean;
  } | null;
  onResetSearch: () => void;
}

export function RecentMatchList({
  matches,
  searchedPlayer,
  onResetSearch,
}: RecentMatchListProps) {
  return (
    <section aria-labelledby="recent-matches-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="recent-matches-heading"
              className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-[#F0E6D2] sm:text-xl"
            >
              {searchedPlayer
                ? `${searchedPlayer.riotId} — Son Maçlar (${searchedPlayer.region})`
                : "Örnek Son Maçlar"}
            </h2>
            {searchedPlayer?.isLive && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0AC8B9]/40 bg-[#0AC8B9]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#0AC8B9]">
                <Radio className="h-3 w-3" />
                <span>Canlı Riot API</span>
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-[#8C9AB0] sm:text-sm">
            {searchedPlayer?.isLive
              ? "Riot Games Match-V5 üzerinden çekilen gerçek son maç geçmişin listeleniyor."
              : "Herhangi bir maça tıklayarak 5v5 istatistikleri ve Zeitnot Baba analizini inceleyebilirsin."}
          </p>
        </div>

        {searchedPlayer && (
          <button
            type="button"
            onClick={onResetSearch}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E2D44] bg-[#0F1D33] px-3 py-1.5 text-xs font-medium text-[#8C9AB0] transition-colors hover:border-[#C89B3C]/50 hover:text-[#F0E6D2] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Örnek Listeye Dön</span>
          </button>
        )}
      </div>

      {matches.length === 0 ? (
        <div className="hextech-card rounded-xl p-6 text-center text-sm text-[#8C9AB0]">
          Bu hesap için gösterilecek son maç bulunamadı.
        </div>
      ) : (
        <div className="space-y-3">
          {matches.map((match) => {
            const kdaRatio = formatKdaRatio(
              match.kills,
              match.deaths,
              match.assists,
            );
            const barColor = match.win ? "bg-[#0AC8B9]" : "bg-[#E84057]";
            const badgeColors = match.win
              ? "border-[#0AC8B9]/35 bg-[#0AC8B9]/12 text-[#0AC8B9]"
              : "border-[#E84057]/35 bg-[#E84057]/12 text-[#E84057]";
            const cardTint = match.win
              ? "hover:border-[#0AC8B9]/45"
              : "hover:border-[#E84057]/45";

            const matchHref = searchedPlayer?.puuid
              ? `/match/${encodeURIComponent(match.matchId)}?puuid=${encodeURIComponent(searchedPlayer.puuid)}`
              : `/match/${encodeURIComponent(match.matchId)}`;

            return (
              <article
                key={match.matchId}
                className={`hextech-card group relative overflow-hidden rounded-xl transition-all duration-200 hover:bg-[#142540]/90 ${cardTint}`}
              >
                {/* Win / Loss left accent strip */}
                <div
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 w-1.5 ${barColor}`}
                />

                <div className="flex flex-col gap-4 py-4 pl-5 pr-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:pl-6 sm:pr-5">
                  {/* Left: Result + Champion + Queue */}
                  <div className="flex items-center gap-3.5 sm:min-w-[235px]">
                    <ChampionAvatar
                      championName={match.championName}
                      championDisplayName={match.championDisplayName}
                      iconUrl={match.championIconUrl}
                      role={match.teamPosition}
                      size="md"
                      highlight={match.mvpBadge === "MVP"}
                    />

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${badgeColors}`}
                        >
                          {match.win ? "Galibiyet" : "Mağlubiyet"}
                        </span>
                        {match.mvpBadge && (
                          <span
                            className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider ${
                              match.mvpBadge === "MVP"
                                ? "bg-[#C89B3C]/20 text-[#DFB75A] ring-1 ring-[#C89B3C]/40"
                                : "bg-[#0AC8B9]/15 text-[#0AC8B9] ring-1 ring-[#0AC8B9]/35"
                            }`}
                          >
                            {match.mvpBadge}
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="truncate font-[family-name:var(--font-display)] text-base font-bold text-[#F0E6D2]">
                          {match.championDisplayName}
                        </span>
                        <span className="text-xs text-[#8C9AB0]">
                          {getRoleLabelTr(match.teamPosition)}
                        </span>
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#8C9AB0]">
                        <span>{match.queueName}</span>
                        <span aria-hidden="true" className="text-[#3E5272]">
                          •
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="h-3 w-3 text-[#8C9AB0]" />
                          {formatDuration(match.gameDurationSeconds)}
                        </span>
                        <span aria-hidden="true" className="text-[#3E5272]">
                          •
                        </span>
                        <span>{match.playedAgo}</span>
                      </div>
                    </div>
                  </div>

                  {/* Middle: Key metrics (KDA, CS/dk, Damage Share) */}
                  <div className="grid grid-cols-3 gap-3 border-t border-[#1E2D44]/80 pt-3 sm:flex sm:flex-1 sm:items-center sm:justify-around sm:border-t-0 sm:pt-0">
                    {/* KDA */}
                    <div>
                      <div className="text-[11px] font-medium uppercase tracking-wider text-[#8C9AB0]">
                        KDA
                      </div>
                      <div className="tabular-nums mt-0.5 font-mono text-sm font-bold text-[#F0E6D2]">
                        {match.kills}
                        <span className="mx-0.5 text-[#607089]">/</span>
                        <span className="text-[#E84057]">{match.deaths}</span>
                        <span className="mx-0.5 text-[#607089]">/</span>
                        {match.assists}
                      </div>
                      <div className="tabular-nums text-[11px] font-medium text-[#0AC8B9]">
                        {kdaRatio} KDA
                      </div>
                    </div>

                    {/* CS */}
                    <div>
                      <div className="text-[11px] font-medium uppercase tracking-wider text-[#8C9AB0]">
                        Minyon (CS)
                      </div>
                      <div className="tabular-nums mt-0.5 font-mono text-sm font-bold text-[#F0E6D2]">
                        {match.csPerMinute.toFixed(1)} CS/dk
                      </div>
                      <div className="tabular-nums text-[11px] text-[#8C9AB0]">
                        Toplam {match.totalCs} CS
                      </div>
                    </div>

                    {/* Damage Share */}
                    <div>
                      <div className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-[#8C9AB0]">
                        <Flame className="h-3 w-3 text-[#C89B3C]" />
                        <span>Hasar Payı</span>
                      </div>
                      <div className="tabular-nums mt-0.5 font-mono text-sm font-bold text-[#DFB75A]">
                        %{match.damageShare.toFixed(1)}
                      </div>
                      <div className="mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-[#091428]">
                        <div
                          className={`h-full rounded-full ${
                            match.win ? "bg-[#0AC8B9]" : "bg-[#E84057]"
                          }`}
                          style={{
                            width: `${Math.min(100, Math.round(match.damageShare * 2.2))}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right: Analyze CTA */}
                  <div className="flex items-center justify-end sm:pl-2">
                    <Link
                      id={`analyze-card-${match.matchId}`}
                      href={matchHref}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#C89B3C]/50 bg-[#091428]/90 px-4 py-2.5 text-xs font-bold text-[#F0E6D2] transition-all hover:border-[#C89B3C] hover:bg-[#C89B3C] hover:text-[#091428] sm:w-auto sm:text-sm"
                    >
                      <Swords className="h-3.5 w-3.5" />
                      <span>Analiz Et</span>
                      <ArrowUpRight className="h-3.5 w-3.5 opacity-75" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
