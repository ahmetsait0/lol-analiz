import { formatDuration, formatKdaRatio } from "@/lib/formatters";
import type { AIAnalysisMode, MatchDetail, PlayerStats } from "@/types/match";

function formatExactPlayerName(player: PlayerStats): string {
  return player.riotIdTagline
    ? `${player.riotIdGameName}#${player.riotIdTagline}`
    : player.riotIdGameName;
}

export function buildMatchDigest(match: MatchDetail): string {
  const blueTeamObj = match.info.teams[0];
  const redTeamObj = match.info.teams[1];
  const timeline = match.timeline;
  const hasStandardLanes = Boolean(timeline?.hasStandardLanes);

  const laneLookup = new Map(
    (timeline?.laneMatchups ?? []).map((m) => [m.role, m]),
  );

  const players = match.info.participants.map((p) => {
    const team: "blue" | "red" = p.teamId === 200 ? "red" : "blue";
    const totalCs = p.totalMinionsKilled + p.neutralMinionsKilled;
    const matchup = hasStandardLanes ? laneLookup.get(p.teamPosition) : undefined;
    const sign = team === "blue" ? 1 : -1;

    return {
      team,
      playerName: formatExactPlayerName(p),
      championName: p.championDisplayName,
      role: p.teamPosition,
      kills: p.kills,
      deaths: p.deaths,
      assists: p.assists,
      kda: formatKdaRatio(p.kills, p.deaths, p.assists),
      cs: totalCs,
      csPerMin: p.csPerMinute,
      damage: p.totalDamageDealtToChampions,
      damageSharePercent: p.damageShare,
      visionScore: p.visionScore,
      wardsPlaced: p.wardsPlaced,
      wardsKilled: p.wardsKilled,
      gold: p.goldEarned,
      win: p.win,
      ...(matchup
        ? {
            laneGoldDiffAt10:
              matchup.goldDiffAt10 !== null ? matchup.goldDiffAt10 * sign : null,
            laneCsDiffAt10:
              matchup.csDiffAt10 !== null ? matchup.csDiffAt10 * sign : null,
            laneGoldDiffAt15:
              matchup.goldDiffAt15 !== null ? matchup.goldDiffAt15 * sign : null,
            laneCsDiffAt15:
              matchup.csDiffAt15 !== null ? matchup.csDiffAt15 * sign : null,
          }
        : {}),
    };
  });

  const milestones = timeline
    ? timeline.points
        .flatMap((pt) => pt.events)
        .filter(
          (ev) =>
            ev.type === "FIRST_BLOOD" ||
            ev.type === "BARON" ||
            ev.type === "DRAGON" ||
            ev.type === "HERALD" ||
            ev.type === "HORDE" ||
            ev.type === "TOWER",
        )
        .slice(0, 22)
    : [];

  const digest = {
    match: {
      matchId: match.metadata.matchId,
      region: match.metadata.region,
      queueName: match.info.queueName,
      gameMode: match.info.gameMode,
      gameVersion: match.info.gameVersion,
      durationFormatted: formatDuration(match.info.gameDuration),
      durationMinutes: Math.round(match.info.gameDuration / 60),
      winner: blueTeamObj.win ? "blue" : "red",
    },
    teams: {
      blue: {
        win: blueTeamObj.win,
        totalKills: blueTeamObj.totalKills,
        totalGold: blueTeamObj.totalGold,
        dragons: blueTeamObj.dragonKills,
        barons: blueTeamObj.baronKills,
        towers: blueTeamObj.towerKills,
        riftHeralds: blueTeamObj.riftHeraldKills,
        voidGrubs: blueTeamObj.voidGrubKills,
      },
      red: {
        win: redTeamObj.win,
        totalKills: redTeamObj.totalKills,
        totalGold: redTeamObj.totalGold,
        dragons: redTeamObj.dragonKills,
        barons: redTeamObj.baronKills,
        towers: redTeamObj.towerKills,
        riftHeralds: redTeamObj.riftHeraldKills,
        voidGrubs: redTeamObj.voidGrubKills,
      },
    },
    timeline: timeline
      ? {
          hasStandardLanes,
          maxBlueLead: timeline.maxBlueLead,
          maxRedLead: timeline.maxRedLead,
          biggestSwing: timeline.biggestSwing,
          milestones,
          ...(hasStandardLanes
            ? {
                laneMatchups: timeline.laneMatchups.map((m) => ({
                  role: m.role,
                  roleLabel: m.roleLabel,
                  blue: m.blue.playerName,
                  blueChampion: m.blue.championName,
                  red: m.red.playerName,
                  redChampion: m.red.championName,
                  goldDiffAt10BlueMinusRed: m.goldDiffAt10,
                  csDiffAt10BlueMinusRed: m.csDiffAt10,
                  goldDiffAt15BlueMinusRed: m.goldDiffAt15,
                  csDiffAt15BlueMinusRed: m.csDiffAt15,
                })),
              }
            : {}),
        }
      : null,
    players,
  };

  return JSON.stringify(digest);
}

export function getZeitnotSystemPrompt(mode: AIAnalysisMode): string {
  const personaBlock =
    mode === "coach"
      ? `TON VE PERSONA — CİDDİ KOÇ MODU (mode: "coach"):
Sen "Zeitnot Baba" adında, yıllarca profesyonel arenada oynamış, tecrübeli, sakin ama sözünü sakınmayan efsanevi bir Türk League of Legends baş koçusun.
- Mikro/makro hataları, koridor dalga ve ekonomi farklarını, objektif kurulumunu (Ejder, Baron, Vadi Alameti, Kule) ve görüş eksikliklerini netçe teşhis et.
- Oyuncuyu boş yere övme veya boş yere yerme; veride ne görüyorsan onu doğrudan, yapıcı ve koçluk tavsiyesi içerecek şekilde söyle.`
      : `TON VE PERSONA — ROAST / KAHVEHANE MODU (mode: "roast"):
Sen "Zeitnot Baba"sın; 5'li veya duo maç sonrası Discord sesli sohbetindeki o efsane, zeki, esprili ve hafif iğneleyici Türk LoL abisi / arkadaş grubu yorumcususun.
- Eğlenceli LoL jargonu ve ince espriler kullan ("totem tuşunu sökmüş", "haritayı kapattı oynuyor", "gizli 6. rakip", "sırtında fıtık çıktı", "minyonla 1v1'de zorlanmış", "karanlık nehre turistik geziye çıkmış").
- Kesinlikle ağır küfür, hakaret veya kırıcı kişisel saldırı kullanma; eleştirilerin tamamen oyun içi istatistiklere dayanan keyifli arkadaş takılması olsun.`;

  return `Sen League of Legends maç sonrası analiz uzmanısın. Sana verilen kompakt JSON maç özetini inceleyip sadece istenen JSON şemasında yanıt ver.

${personaBlock}

ZORUNLU KURALLAR (ASLA İHLAL ETME):
1. Tüm metinler doğal, akıcı ve LoL jargonu doğru kullanılan Türkçe olmalıdır.
2. Hem Mavi Takım ("blueTeam") hem de Kırmızı Takım ("redTeam") için AYRI AYRI 1 "mvp" ve 1 "worst" (En Zayıf Halka) seç. Aynı takımdan aynı oyuncuyu hem MVP hem worst olarak ASLA seçme.
3. Seçtiğin her oyuncunun "playerName" ve "championName" alanları, sana verilen JSON'daki "players" dizisindeki değerlerle HARFİ HARFİNE AYNI olmalıdır (örneğin "KaranlıkOk#TR1", "Ahri"). Kısaltma veya değişiklik yapma.
4. Her gerekçede ("reason") ve kırılma anında ("turningPoint") mutlaka gerçek sayısal kanıt kullan (ör. hasar payı %, CS/dk, görüş skoru, KDA, 10./15. dk koridor altın/CS farkı, altın dönüş penceresi, Baron/Ejder/Kule sayısı). Veri uydurma.
5. Destek ("UTILITY") rolündeki oyuncuları düşük CS üzerinden ASLA eleştirme; onları görüş skoru, asist/skor katılımı, totem dikme/temizleme ve ölüm sayısına göre adil değerlendir.
6. Eğer "hasStandardLanes" false ise (ARAM, Arena vb.) koridor eşleşmesi veya 10./15. dk koridor farkından bahsetme.
7. Uzunluk sınırlarına uy:
   - "mode": Tam olarak "${mode}"
   - "headline": En fazla 12 kelime, çarpıcı tek cümle
   - "summary": 2-3 cümle
   - "turningPoint": 2-3 cümle (zaman çizelgesi varsa dakika ve altın kırılmasını vurgula)
   - Her oyuncu "tag": 2-4 kelimelik vurucu Türkçe lakap
   - Her oyuncu "reason": 2-3 cümle somut istatistiksel gerekçe
   - "closingNote": 1-2 cümle Zeitnot Baba kapanış sözü/tavsiyesi`;
}
