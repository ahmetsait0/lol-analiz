import { Clock, Swords, Flame, Crown, Castle } from "lucide-react";
import { formatDuration, formatGoldShort } from "@/lib/formatters";
import type { MatchDetail } from "@/types/match";

interface MatchOverviewCardsProps {
  match: MatchDetail;
}

export function MatchOverviewCards({ match }: MatchOverviewCardsProps) {
  const blueTeam = match.info.teams[0];
  const redTeam = match.info.teams[1];
  const goldDiff = blueTeam.totalGold - redTeam.totalGold;

  return (
    <section aria-label="Maç Özeti ve Objektifler">
      {/* Top 3 summary cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {/* Match Duration & Queue */}
        <div className="hextech-card rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#8C9AB0]">
            <span>Maç Süresi</span>
            <Clock className="h-4 w-4 text-[#C89B3C]" />
          </div>
          <div className="tabular-nums mt-2 font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#F0E6D2]">
            {formatDuration(match.info.gameDuration)}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#8C9AB0]">
            <span>{match.info.queueName}</span>
            <span className="text-[#3E5272]">•</span>
            <span>Yama {match.info.gameVersion}</span>
            <span className="text-[#3E5272]">•</span>
            <span>{match.info.playedAgo}</span>
          </div>
        </div>

        {/* Total Score & Gold */}
        <div className="hextech-card rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#8C9AB0]">
            <span>Toplam Skor</span>
            <Swords className="h-4 w-4 text-[#0AC8B9]" />
          </div>
          <div className="tabular-nums mt-2 flex items-baseline gap-2.5 font-[family-name:var(--font-display)] text-2xl font-extrabold">
            <span className="text-[#0AC8B9]">{blueTeam.totalKills}</span>
            <span className="text-base font-semibold text-[#607089]">vs</span>
            <span className="text-[#E84057]">{redTeam.totalKills}</span>
          </div>
          <div className="tabular-nums mt-1 flex flex-wrap items-center gap-2 text-xs text-[#8C9AB0]">
            <span>
              Mavi:{" "}
              <strong className="text-[#F0E6D2]">
                {formatGoldShort(blueTeam.totalGold)}
              </strong>
            </span>
            <span className="text-[#3E5272]">•</span>
            <span>
              Kırmızı:{" "}
              <strong className="text-[#F0E6D2]">
                {formatGoldShort(redTeam.totalGold)}
              </strong>
            </span>
            <span className="text-[#3E5272]">•</span>
            <span
              className={goldDiff >= 0 ? "text-[#0AC8B9]" : "text-[#E84057]"}
            >
              {goldDiff >= 0 ? "+" : ""}
              {formatGoldShort(goldDiff)} fark
            </span>
          </div>
        </div>

        {/* Dragons / Barons / Towers */}
        <div className="hextech-card rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#8C9AB0]">
            <span>Ejder / Baron / Kule</span>
            <Crown className="h-4 w-4 text-[#DFB75A]" />
          </div>

          <div className="mt-2.5 space-y-2 text-xs">
            <div className="flex items-center justify-between rounded-lg bg-[#091428]/70 px-3 py-1.5">
              <span className="font-semibold text-[#0AC8B9]">Mavi Takım</span>
              <div className="tabular-nums flex items-center gap-3 font-mono font-semibold text-[#F0E6D2]">
                <span title="Ejder">
                  <Flame className="mr-1 inline h-3.5 w-3.5 text-[#DFB75A]" />
                  {blueTeam.dragonKills}
                </span>
                <span title="Baron">
                  <Crown className="mr-1 inline h-3.5 w-3.5 text-[#0AC8B9]" />
                  {blueTeam.baronKills}
                </span>
                <span title="Kule">
                  <Castle className="mr-1 inline h-3.5 w-3.5 text-[#8C9AB0]" />
                  {blueTeam.towerKills}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-[#091428]/70 px-3 py-1.5">
              <span className="font-semibold text-[#E84057]">
                Kırmızı Takım
              </span>
              <div className="tabular-nums flex items-center gap-3 font-mono font-semibold text-[#F0E6D2]">
                <span title="Ejder">
                  <Flame className="mr-1 inline h-3.5 w-3.5 text-[#DFB75A]" />
                  {redTeam.dragonKills}
                </span>
                <span title="Baron">
                  <Crown className="mr-1 inline h-3.5 w-3.5 text-[#E84057]" />
                  {redTeam.baronKills}
                </span>
                <span title="Kule">
                  <Castle className="mr-1 inline h-3.5 w-3.5 text-[#8C9AB0]" />
                  {redTeam.towerKills}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
