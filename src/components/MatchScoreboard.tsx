import {
  Eye,
  Coins,
  Flame,
  Crown,
  Trophy,
  AlertTriangle,
} from "lucide-react";
import { ChampionAvatar } from "@/components/ChampionAvatar";
import {
  formatGoldShort,
  formatKdaRatio,
  formatNumberTr,
  getRoleLabelTr,
} from "@/lib/formatters";
import type {
  MatchDetail,
  PlayerStats,
  TeamObjectives,
  ZeitnotAnalysis,
  ZeitnotPlayerHighlight,
} from "@/types/match";

interface MatchScoreboardProps {
  match: MatchDetail;
  zeitnotReport?: ZeitnotAnalysis | null;
}

function matchesHighlight(
  player: PlayerStats,
  highlight: ZeitnotPlayerHighlight,
): boolean {
  const fullId =
    `${player.riotIdGameName}#${player.riotIdTagline}`.toLowerCase();
  const targetName = highlight.playerName.trim().toLowerCase();
  if (
    fullId === targetName ||
    player.riotIdGameName.toLowerCase() === targetName ||
    (targetName.includes("#") &&
      player.riotIdGameName.toLowerCase() === targetName.split("#")[0]?.trim())
  ) {
    return true;
  }

  const targetChamp = highlight.championName.trim().toLowerCase();
  return (
    Boolean(targetChamp) &&
    (player.championDisplayName.toLowerCase() === targetChamp ||
      player.championName.toLowerCase() === targetChamp)
  );
}

function getZeitnotBadge(
  player: PlayerStats,
  report?: ZeitnotAnalysis | null,
): "mvp" | "worst" | null {
  if (!report) return null;
  const teamEval = player.teamId === 100 ? report.blueTeam : report.redTeam;
  if (matchesHighlight(player, teamEval.mvp)) {
    return "mvp";
  }
  if (matchesHighlight(player, teamEval.worst)) {
    return "worst";
  }
  return null;
}

function TeamTable({
  teamName,
  teamColor,
  objectives,
  players,
  maxDamageInMatch,
  zeitnotReport,
}: {
  teamName: string;
  teamColor: "blue" | "red";
  objectives: TeamObjectives;
  players: PlayerStats[];
  maxDamageInMatch: number;
  zeitnotReport?: ZeitnotAnalysis | null;
}) {
  const isWin = objectives.win;
  const accentText =
    teamColor === "blue" ? "text-[#0AC8B9]" : "text-[#E84057]";
  const headerBar =
    teamColor === "blue"
      ? "border-b border-[#0AC8B9]/25 bg-[#0AC8B9]/[0.07]"
      : "border-b border-[#E84057]/25 bg-[#E84057]/[0.07]";
  const damageFill =
    teamColor === "blue" ? "bg-[#0AC8B9]" : "bg-[#E84057]";

  return (
    <div className="hextech-card overflow-hidden rounded-2xl">
      {/* Team header */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5 ${headerBar}`}
      >
        <div className="flex items-center gap-3">
          <h3
            className={`font-[family-name:var(--font-display)] text-base font-extrabold ${accentText}`}
          >
            {teamName}
          </h3>
          <span
            className={`rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
              isWin
                ? "border-[#0AC8B9]/40 bg-[#0AC8B9]/15 text-[#0AC8B9]"
                : "border-[#E84057]/40 bg-[#E84057]/15 text-[#E84057]"
            }`}
          >
            {isWin ? "Galibiyet" : "Mağlubiyet"}
          </span>
        </div>

        <div className="tabular-nums flex flex-wrap items-center gap-4 text-xs text-[#8C9AB0]">
          <span>
            Skor:{" "}
            <strong className="font-mono text-[#F0E6D2]">
              {objectives.totalKills}
            </strong>
          </span>
          <span>
            Altın:{" "}
            <strong className="font-mono text-[#DFB75A]">
              {formatGoldShort(objectives.totalGold)}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1">
            <Flame className="h-3.5 w-3.5 text-[#DFB75A]" />
            {objectives.dragonKills} Ejder
          </span>
          <span className="inline-flex items-center gap-1">
            <Crown className="h-3.5 w-3.5 text-[#C89B3C]" />
            {objectives.baronKills} Baron
          </span>
        </div>
      </div>

      {/* Desktop Column Headers */}
      <div className="hidden grid-cols-[minmax(235px,2.1fr)_105px_80px_minmax(145px,1.25fr)_80px_80px_minmax(195px,auto)] items-center gap-3 border-b border-[#1E2D44] bg-[#091428]/55 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#8C9AB0] lg:grid">
        <span>Oyuncu / Şampiyon</span>
        <span>K / D / A</span>
        <span>CS</span>
        <span>Toplam Hasar</span>
        <span>Görüş</span>
        <span>Altın</span>
        <span>Eşyalar</span>
      </div>

      {/* Player rows */}
      <div className="divide-y divide-[#1E2D44]/80">
        {players.map((player) => {
          const totalCs =
            player.totalMinionsKilled + player.neutralMinionsKilled;
          const kdaRatio = formatKdaRatio(
            player.kills,
            player.deaths,
            player.assists,
          );
          const damagePctOfMax = Math.max(
            6,
            Math.round(
              (player.totalDamageDealtToChampions / maxDamageInMatch) * 100,
            ),
          );
          const zeitnotBadge = getZeitnotBadge(player, zeitnotReport);

          const rowHighlight =
            zeitnotBadge === "mvp"
              ? "bg-[#C89B3C]/[0.11] ring-1 ring-inset ring-[#C89B3C]/40"
              : zeitnotBadge === "worst"
                ? "bg-[#E84057]/[0.09] ring-1 ring-inset ring-[#E84057]/35"
                : player.isTargetPlayer
                  ? "bg-[#C89B3C]/[0.07] ring-1 ring-inset ring-[#C89B3C]/20"
                  : "hover:bg-[#142540]/60";

          return (
            <div
              key={player.puuid}
              className={`px-4 py-3.5 transition-colors sm:px-5 ${rowHighlight}`}
            >
              {/* Desktop Row */}
              <div className="hidden grid-cols-[minmax(235px,2.1fr)_105px_80px_minmax(145px,1.25fr)_80px_80px_minmax(195px,auto)] items-center gap-3 lg:grid">
                {/* Player & Champion */}
                <div className="flex min-w-0 items-center gap-3">
                  <ChampionAvatar
                    championName={player.championName}
                    championDisplayName={player.championDisplayName}
                    iconUrl={player.championIconUrl}
                    role={player.teamPosition}
                    level={player.champLevel}
                    size="sm"
                    highlight={
                      zeitnotBadge === "mvp" || Boolean(player.isTargetPlayer)
                    }
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`truncate text-sm font-bold ${
                          player.isTargetPlayer
                            ? "text-[#DFB75A]"
                            : "text-[#F0E6D2]"
                        }`}
                      >
                        {player.riotIdGameName}
                        <span className="font-normal text-[#607089]">
                          #{player.riotIdTagline}
                        </span>
                      </span>
                      {zeitnotBadge === "mvp" && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#C89B3C]/20 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-[#DFB75A] ring-1 ring-[#C89B3C]/50">
                          <Trophy className="h-2.5 w-2.5" />
                          <span>MVP</span>
                        </span>
                      )}
                      {zeitnotBadge === "worst" && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#E84057]/20 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide text-[#F599A6] ring-1 ring-[#E84057]/50">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          <span>Zayıf Halka</span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-[#8C9AB0]">
                      <span className="font-medium text-[#D8D0BE]">
                        {player.championDisplayName}
                      </span>
                      <span className="text-[#3E5272]">•</span>
                      <span>{getRoleLabelTr(player.teamPosition)}</span>
                    </div>
                  </div>
                </div>

                {/* KDA */}
                <div className="tabular-nums">
                  <div className="font-mono text-sm font-bold text-[#F0E6D2]">
                    {player.kills}/{player.deaths}/{player.assists}
                  </div>
                  <div className="text-[11px] font-medium text-[#8C9AB0]">
                    {kdaRatio} KDA
                  </div>
                </div>

                {/* CS */}
                <div className="tabular-nums">
                  <div className="font-mono text-sm font-semibold text-[#F0E6D2]">
                    {totalCs}
                  </div>
                  <div className="text-[11px] text-[#8C9AB0]">
                    {player.csPerMinute.toFixed(1)}/dk
                  </div>
                </div>

                {/* Total Damage with visual progress bar */}
                <div className="tabular-nums pr-2">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-[#F0E6D2]">
                      {formatNumberTr(player.totalDamageDealtToChampions)}
                    </span>
                    <span className="text-[11px] text-[#8C9AB0]">
                      %{player.damageShare.toFixed(1)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#091428]">
                    <div
                      className={`h-full rounded-full ${damageFill}`}
                      style={{ width: `${damagePctOfMax}%` }}
                    />
                  </div>
                </div>

                {/* Vision Score */}
                <div className="tabular-nums">
                  <div className="flex items-center gap-1 font-mono text-sm font-semibold text-[#F0E6D2]">
                    <Eye className="h-3.5 w-3.5 text-[#0AC8B9]" />
                    <span>{player.visionScore}</span>
                  </div>
                  <div className="text-[11px] text-[#8C9AB0]">
                    {player.wardsPlaced} / {player.wardsKilled}
                  </div>
                </div>

                {/* Gold */}
                <div className="tabular-nums">
                  <div className="flex items-center gap-1 font-mono text-sm font-semibold text-[#DFB75A]">
                    <Coins className="h-3.5 w-3.5 text-[#C89B3C]" />
                    <span>{formatGoldShort(player.goldEarned)}</span>
                  </div>
                  <div className="text-[11px] text-[#8C9AB0]">
                    {formatNumberTr(player.goldEarned)}
                  </div>
                </div>

                {/* Item slots (6 items + 1 trinket) */}
                <div className="flex items-center gap-1">
                  {player.items.map((item, idx) => (
                    <div
                      key={idx}
                      title={item ? item.name : "Boş Eşya Slotu"}
                      className={`flex h-7 w-7 items-center justify-center overflow-hidden rounded border font-mono text-[9px] font-bold tracking-tighter ${
                        item
                          ? "border-[#2B4063] bg-[#0A162B] text-[#DFB75A]"
                          : "border-[#1E2D44]/70 bg-[#091428]/70 text-[#3E5272]"
                      }`}
                    >
                      {item?.iconUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.iconUrl}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : item ? (
                        item.shortCode
                      ) : (
                        "—"
                      )}
                    </div>
                  ))}
                  <div
                    title={
                      player.trinket ? player.trinket.name : "Ziynet Slotu"
                    }
                    className="ml-1 flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border border-[#C89B3C]/40 bg-[#091428] font-mono text-[9px] font-bold text-[#0AC8B9]"
                  >
                    {player.trinket?.iconUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={player.trinket.iconUrl}
                        alt={player.trinket.name}
                        className="h-full w-full object-cover"
                      />
                    ) : player.trinket ? (
                      player.trinket.shortCode
                    ) : (
                      "ZYN"
                    )}
                  </div>
                </div>
              </div>

              {/* Mobile & Tablet Card Layout (< lg) */}
              <div className="space-y-3 lg:hidden">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <ChampionAvatar
                      championName={player.championName}
                      championDisplayName={player.championDisplayName}
                      iconUrl={player.championIconUrl}
                      role={player.teamPosition}
                      level={player.champLevel}
                      size="sm"
                      highlight={
                        zeitnotBadge === "mvp" || Boolean(player.isTargetPlayer)
                      }
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`truncate text-sm font-bold ${
                            player.isTargetPlayer
                              ? "text-[#DFB75A]"
                              : "text-[#F0E6D2]"
                          }`}
                        >
                          {player.riotIdGameName}
                        </span>
                        {zeitnotBadge === "mvp" && (
                          <span className="inline-flex items-center gap-1 rounded bg-[#C89B3C]/20 px-1.5 py-0.5 text-[10px] font-extrabold text-[#DFB75A] ring-1 ring-[#C89B3C]/50">
                            <Trophy className="h-2.5 w-2.5" />
                            <span>MVP</span>
                          </span>
                        )}
                        {zeitnotBadge === "worst" && (
                          <span className="inline-flex items-center gap-1 rounded bg-[#E84057]/20 px-1.5 py-0.5 text-[10px] font-extrabold text-[#F599A6] ring-1 ring-[#E84057]/50">
                            <AlertTriangle className="h-2.5 w-2.5" />
                            <span>Zayıf Halka</span>
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#8C9AB0]">
                        {player.championDisplayName} •{" "}
                        {getRoleLabelTr(player.teamPosition)}
                      </div>
                    </div>
                  </div>

                  <div className="tabular-nums text-right">
                    <div className="font-mono text-sm font-bold text-[#F0E6D2]">
                      {player.kills}/{player.deaths}/{player.assists}
                    </div>
                    <div className="text-[11px] text-[#8C9AB0]">
                      {kdaRatio} KDA
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#091428]/70 px-3 py-2 text-xs">
                  <div className="tabular-nums">
                    <span className="text-[#8C9AB0]">CS: </span>
                    <strong className="font-mono text-[#F0E6D2]">
                      {totalCs}
                    </strong>{" "}
                    <span className="text-[11px] text-[#8C9AB0]">
                      ({player.csPerMinute.toFixed(1)})
                    </span>
                  </div>
                  <div className="tabular-nums">
                    <span className="text-[#8C9AB0]">Görüş: </span>
                    <strong className="font-mono text-[#F0E6D2]">
                      {player.visionScore}
                    </strong>
                  </div>
                  <div className="tabular-nums text-right">
                    <span className="text-[#8C9AB0]">Altın: </span>
                    <strong className="font-mono text-[#DFB75A]">
                      {formatGoldShort(player.goldEarned)}
                    </strong>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  {/* Damage bar */}
                  <div className="tabular-nums min-w-[140px] flex-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#8C9AB0]">
                        Hasar:{" "}
                        <strong className="font-mono text-[#F0E6D2]">
                          {formatNumberTr(player.totalDamageDealtToChampions)}
                        </strong>
                      </span>
                      <span className="text-[#8C9AB0]">
                        %{player.damageShare.toFixed(1)}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#091428]">
                      <div
                        className={`h-full rounded-full ${damageFill}`}
                        style={{ width: `${damagePctOfMax}%` }}
                      />
                    </div>
                  </div>

                  {/* Items */}
                  <div className="flex items-center gap-1">
                    {player.items.map((item, idx) => (
                      <div
                        key={idx}
                        title={item ? item.name : "Boş Eşya Slotu"}
                        className={`flex h-6 w-6 items-center justify-center overflow-hidden rounded border font-mono text-[8px] font-bold ${
                          item
                            ? "border-[#2B4063] bg-[#0A162B] text-[#DFB75A]"
                            : "border-[#1E2D44]/70 bg-[#091428]/70 text-[#3E5272]"
                        }`}
                      >
                        {item?.iconUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.iconUrl}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : item ? (
                          item.shortCode
                        ) : (
                          "—"
                        )}
                      </div>
                    ))}
                    <div
                      title={
                        player.trinket ? player.trinket.name : "Ziynet Slotu"
                      }
                      className="ml-0.5 flex h-6 w-6 items-center justify-center overflow-hidden rounded-full border border-[#C89B3C]/40 bg-[#091428] font-mono text-[8px] font-bold text-[#0AC8B9]"
                    >
                      {player.trinket?.iconUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={player.trinket.iconUrl}
                          alt={player.trinket.name}
                          className="h-full w-full object-cover"
                        />
                      ) : player.trinket ? (
                        player.trinket.shortCode
                      ) : (
                        "ZYN"
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function MatchScoreboard({
  match,
  zeitnotReport,
}: MatchScoreboardProps) {
  const bluePlayers = match.info.participants.filter((p) => p.teamId === 100);
  const redPlayers = match.info.participants.filter((p) => p.teamId === 200);

  const maxDamageInMatch = Math.max(
    1,
    ...match.info.participants.map((p) => p.totalDamageDealtToChampions),
  );

  return (
    <section aria-labelledby="scoreboard-heading" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h2
            id="scoreboard-heading"
            className="font-[family-name:var(--font-display)] text-lg font-bold text-[#F0E6D2] sm:text-xl"
          >
            5v5 Maç Skor Tablosu
          </h2>
          {zeitnotReport && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C89B3C]/40 bg-[#C89B3C]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#DFB75A]">
              <Crown className="h-3 w-3" />
              <span>Zeitnot Baba Karnesi İşaretli</span>
            </span>
          )}
        </div>
        <span className="text-xs text-[#8C9AB0]">
          Eşya kutularının üzerine gelerek Türkçe eşya adını görebilirsin.
        </span>
      </div>

      <TeamTable
        teamName="Mavi Takım"
        teamColor="blue"
        objectives={match.info.teams[0]}
        players={bluePlayers}
        maxDamageInMatch={maxDamageInMatch}
        zeitnotReport={zeitnotReport}
      />

      <TeamTable
        teamName="Kırmızı Takım"
        teamColor="red"
        objectives={match.info.teams[1]}
        players={redPlayers}
        maxDamageInMatch={maxDamageInMatch}
        zeitnotReport={zeitnotReport}
      />
    </section>
  );
}
