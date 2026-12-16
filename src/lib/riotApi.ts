import {
  parseRiotTimeline,
  type RiotTimelineDto,
  type TimelineParticipantMeta,
} from "@/lib/timelineParser";
import type {
  ItemSlot,
  LaneRole,
  MatchDetail,
  MatchSummary,
  MatchTimelineSummary,
  PlayerStats,
  ServerRegion,
  TeamObjectives,
} from "@/types/match";

type RegionalCluster = "europe" | "americas" | "asia";

const REGION_CLUSTER: Record<ServerRegion, RegionalCluster> = {
  TR1: "europe",
  EUW1: "europe",
  EUN1: "europe",
  NA1: "americas",
  KR: "asia",
};

const QUEUE_LABELS_TR: Record<number, string> = {
  400: "Normal (Sıralı Seçim)",
  420: "Dereceli Tek/Çift",
  430: "Normal (Kapalı Seçim)",
  440: "Esnek Dereceli",
  450: "ARAM",
  490: "Hızlı Oyun",
  700: "Clash",
  900: "ARURF",
  1700: "Arena",
  1900: "URF",
};

const DDRAGON_CHAMP_FIX: Record<string, string> = {
  FiddleSticks: "Fiddlesticks",
};

let cachedDdragonVersion: { value: string; expiresAt: number } | null = null;
const cachedItemsByVersion = new Map<
  string,
  { map: Record<number, string>; expiresAt: number }
>();

export class RiotApiError extends Error {
  statusCode: number;
  riotCode?: number;

  constructor(message: string, statusCode: number, riotCode?: number) {
    super(message);
    this.name = "RiotApiError";
    this.statusCode = statusCode;
    this.riotCode = riotCode;
  }
}

export function getClusterForRegion(region: ServerRegion): RegionalCluster {
  return REGION_CLUSTER[region] ?? "europe";
}

export function inferRegionFromMatchId(matchId: string): ServerRegion {
  const prefix = matchId.split("_")[0]?.toUpperCase();
  if (
    prefix === "TR1" ||
    prefix === "EUW1" ||
    prefix === "EUN1" ||
    prefix === "NA1" ||
    prefix === "KR"
  ) {
    return prefix;
  }
  return "TR1";
}

export function splitRiotId(
  rawInput: string,
  defaultRegion: ServerRegion,
): { gameName: string; tagLine: string } {
  const trimmed = rawInput.trim();
  const hashIdx = trimmed.lastIndexOf("#");
  if (hashIdx > 0 && hashIdx < trimmed.length - 1) {
    const gameName = trimmed.slice(0, hashIdx).trim();
    const tagLine = trimmed.slice(hashIdx + 1).trim();
    return { gameName, tagLine };
  }
  const fallbackTag =
    defaultRegion === "TR1"
      ? "TR1"
      : defaultRegion === "EUW1"
        ? "EUW"
        : defaultRegion === "EUN1"
          ? "EUNE"
          : defaultRegion === "NA1"
            ? "NA1"
            : "KR1";
  return { gameName: trimmed, tagLine: fallbackTag };
}

function getApiKey(): string {
  const key = process.env.RIOT_API_KEY?.trim();
  if (!key) {
    throw new RiotApiError(
      "RIOT_API_KEY tanımlı değil. Proje kökündeki .env.local dosyasına Riot API anahtarını ekle.",
      503,
    );
  }
  return key;
}

async function riotFetch<T>(url: string): Promise<T> {
  const apiKey = getApiKey();
  const res = await fetch(url, {
    headers: {
      "X-Riot-Token": apiKey,
    },
    cache: "no-store",
  });

  if (res.ok) {
    return (await res.json()) as T;
  }

  let riotMessage = "";
  try {
    const body = (await res.json()) as {
      status?: { message?: string; status_code?: number };
    };
    riotMessage = body?.status?.message ?? "";
  } catch {
    riotMessage = "";
  }

  if (res.status === 401) {
    throw new RiotApiError(
      `Riot API anahtarı geçersiz veya tanınmadı (HTTP 401${riotMessage ? ` — ${riotMessage}` : ""}). developer.riotgames.com üzerinden yeni bir Development API Key oluşturup .env.local dosyasındaki RIOT_API_KEY değerini güncelle.`,
      401,
      401,
    );
  }
  if (res.status === 403) {
    throw new RiotApiError(
      `Riot API anahtarının süresi dolmuş veya erişim yetkisi yok (HTTP 403${riotMessage ? ` — ${riotMessage}` : ""}). Riot Developer Portal'dan yeni bir 24 saatlik anahtar oluştur.`,
      403,
      403,
    );
  }
  if (res.status === 404) {
    throw new RiotApiError(
      "Oyuncu veya maç bulunamadı (HTTP 404). Riot ID'yi (Örn: DOBRO VECER#TR68) ve seçili sunucuyu kontrol et.",
      404,
      404,
    );
  }
  if (res.status === 429) {
    throw new RiotApiError(
      "Riot API istek limiti aşıldı (HTTP 429). Birkaç saniye bekleyip tekrar dene.",
      429,
      429,
    );
  }

  throw new RiotApiError(
    `Riot API hatası oluştu (HTTP ${res.status}${riotMessage ? ` — ${riotMessage}` : ""}).`,
    res.status >= 500 ? 502 : res.status,
    res.status,
  );
}

export async function getLatestDdragonVersion(): Promise<string> {
  const now = Date.now();
  if (cachedDdragonVersion && cachedDdragonVersion.expiresAt > now) {
    return cachedDdragonVersion.value;
  }

  try {
    const res = await fetch(
      "https://ddragon.leagueoflegends.com/api/versions.json",
      { cache: "no-store" },
    );
    if (res.ok) {
      const versions = (await res.json()) as string[];
      if (versions?.[0]) {
        cachedDdragonVersion = {
          value: versions[0],
          expiresAt: now + 1000 * 60 * 60 * 6,
        };
        return versions[0];
      }
    }
  } catch {
    // fallback below
  }

  return "16.24.1";
}

export async function getTurkishItemNames(
  version: string,
): Promise<Record<number, string>> {
  const now = Date.now();
  const cached = cachedItemsByVersion.get(version);
  if (cached && cached.expiresAt > now) {
    return cached.map;
  }

  try {
    const res = await fetch(
      `https://ddragon.leagueoflegends.com/cdn/${version}/data/tr_TR/item.json`,
      { cache: "no-store" },
    );
    if (res.ok) {
      const payload = (await res.json()) as {
        data?: Record<string, { name?: string }>;
      };
      const map: Record<number, string> = {};
      if (payload.data) {
        for (const [idStr, itemData] of Object.entries(payload.data)) {
          const id = Number(idStr);
          if (!Number.isNaN(id) && itemData?.name) {
            map[id] = itemData.name;
          }
        }
      }
      cachedItemsByVersion.set(version, {
        map,
        expiresAt: now + 1000 * 60 * 60 * 6,
      });
      return map;
    }
  } catch {
    // fallback empty map
  }

  return {};
}

export function normalizeDdragonChampionKey(championName: string): string {
  return DDRAGON_CHAMP_FIX[championName] ?? championName;
}

export function getChampionIconUrl(
  championName: string,
  version: string,
): string {
  const key = normalizeDdragonChampionKey(championName);
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${key}.png`;
}

export function getItemIconUrl(itemId: number, version: string): string {
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/item/${itemId}.png`;
}

function formatPlayedAgoTr(timestampMs: number): string {
  if (!timestampMs) return "Az önce";
  const diffMinutes = Math.max(
    1,
    Math.floor((Date.now() - timestampMs) / 60000),
  );
  if (diffMinutes < 60) return `${diffMinutes} dk önce`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} saat önce`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Dün";
  return `${diffDays} gün önce`;
}

function normalizeLaneRole(pos: string | undefined, idx: number): LaneRole {
  if (
    pos === "TOP" ||
    pos === "JUNGLE" ||
    pos === "MIDDLE" ||
    pos === "BOTTOM" ||
    pos === "UTILITY"
  ) {
    return pos;
  }
  const fallbackOrder: LaneRole[] = [
    "TOP",
    "JUNGLE",
    "MIDDLE",
    "BOTTOM",
    "UTILITY",
  ];
  return fallbackOrder[idx % 5];
}

function buildShortCode(name: string, id: number): string {
  const letters = name
    .replace(/[^a-zA-ZÇĞİÖŞÜçğıöşü]/g, "")
    .slice(0, 3)
    .toUpperCase();
  return letters || String(id).slice(-3);
}

// Raw Riot API interfaces (partial)
export interface RiotAccountDto {
  puuid: string;
  gameName: string;
  tagLine: string;
}

interface RiotMatchParticipantDto {
  participantId?: number;
  puuid: string;
  riotIdGameName?: string;
  riotIdTagline?: string;
  summonerName?: string;
  summonerLevel?: number;
  teamId: 100 | 200;
  teamPosition?: string;
  individualPosition?: string;
  championId: number;
  championName: string;
  champLevel: number;
  kills: number;
  deaths: number;
  assists: number;
  totalMinionsKilled: number;
  neutralMinionsKilled: number;
  totalDamageDealtToChampions: number;
  visionScore: number;
  wardsPlaced: number;
  wardsKilled: number;
  goldEarned: number;
  item0: number;
  item1: number;
  item2: number;
  item3: number;
  item4: number;
  item5: number;
  item6: number;
  win: boolean;
}

interface RiotMatchTeamDto {
  teamId: 100 | 200;
  win: boolean;
  objectives?: {
    baron?: { kills: number };
    dragon?: { kills: number };
    tower?: { kills: number };
    riftHerald?: { kills: number };
    horde?: { kills: number };
  };
}

interface RiotMatchDto {
  metadata: {
    dataVersion: string;
    matchId: string;
    participants: string[];
  };
  info: {
    gameCreation: number;
    gameEndTimestamp?: number;
    gameDuration: number;
    gameMode: string;
    queueId: number;
    gameVersion: string;
    participants: RiotMatchParticipantDto[];
    teams: RiotMatchTeamDto[];
  };
}

export async function fetchAccountByRiotId(
  gameName: string,
  tagLine: string,
  region: ServerRegion,
): Promise<RiotAccountDto> {
  const cluster = getClusterForRegion(region);
  const url = `https://${cluster}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;
  return riotFetch<RiotAccountDto>(url);
}

export async function fetchMatchIdsByPuuid(
  puuid: string,
  region: ServerRegion,
  count = 5,
): Promise<string[]> {
  const cluster = getClusterForRegion(region);
  const url = `https://${cluster}.api.riotgames.com/lol/match/v5/matches/by-puuid/${encodeURIComponent(puuid)}/ids?start=0&count=${count}`;
  return riotFetch<string[]>(url);
}

async function fetchRawMatch(
  matchId: string,
  region?: ServerRegion,
): Promise<RiotMatchDto> {
  const resolvedRegion = region ?? inferRegionFromMatchId(matchId);
  const cluster = getClusterForRegion(resolvedRegion);
  const url = `https://${cluster}.api.riotgames.com/lol/match/v5/matches/${encodeURIComponent(matchId)}`;
  return riotFetch<RiotMatchDto>(url);
}

async function fetchRawMatchTimeline(
  matchId: string,
  region?: ServerRegion,
): Promise<RiotTimelineDto> {
  const resolvedRegion = region ?? inferRegionFromMatchId(matchId);
  const cluster = getClusterForRegion(resolvedRegion);
  const url = `https://${cluster}.api.riotgames.com/lol/match/v5/matches/${encodeURIComponent(matchId)}/timeline`;
  return riotFetch<RiotTimelineDto>(url);
}

function mapRawMatchToDetail(
  raw: RiotMatchDto,
  ddragonVersion: string,
  itemNames: Record<number, string>,
  targetPuuid?: string,
  rawTimeline?: RiotTimelineDto | null,
): MatchDetail {
  const region = inferRegionFromMatchId(raw.metadata.matchId);
  const durationMinutes = Math.max(1, raw.info.gameDuration / 60);

  const teamTotalDamage: Record<100 | 200, number> = {
    100: 0,
    200: 0,
  };
  for (const p of raw.info.participants) {
    const tid = p.teamId === 200 ? 200 : 100;
    teamTotalDamage[tid] += p.totalDamageDealtToChampions;
  }

  const participants: PlayerStats[] = raw.info.participants.map((p, idx) => {
    const tid: 100 | 200 = p.teamId === 200 ? 200 : 100;
    const totalCs = p.totalMinionsKilled + p.neutralMinionsKilled;
    const teamDmg = Math.max(1, teamTotalDamage[tid]);
    const damageShare = Number(
      ((p.totalDamageDealtToChampions / teamDmg) * 100).toFixed(1),
    );
    const csPerMinute = Number((totalCs / durationMinutes).toFixed(1));

    const makeItem = (itemId: number): ItemSlot | null => {
      if (!itemId || itemId <= 0) return null;
      const itemName = itemNames[itemId] ?? `Eşya #${itemId}`;
      return {
        itemId,
        name: itemName,
        shortCode: buildShortCode(itemName, itemId),
        iconUrl: getItemIconUrl(itemId, ddragonVersion),
      };
    };

    const items = [
      makeItem(p.item0),
      makeItem(p.item1),
      makeItem(p.item2),
      makeItem(p.item3),
      makeItem(p.item4),
      makeItem(p.item5),
    ];

    const trinket = makeItem(p.item6);
    const displayName = p.riotIdGameName || p.summonerName || "Oyuncu";
    const tagline = p.riotIdTagline || region;

    return {
      puuid: p.puuid,
      riotIdGameName: displayName,
      riotIdTagline: tagline,
      summonerLevel: p.summonerLevel ?? 1,
      rankLabel: "Dereceli",
      teamId: tid,
      teamPosition: normalizeLaneRole(
        p.teamPosition || p.individualPosition,
        idx,
      ),
      championId: p.championId,
      championName: p.championName,
      championDisplayName: p.championName,
      championIconUrl: getChampionIconUrl(p.championName, ddragonVersion),
      champLevel: p.champLevel,
      kills: p.kills,
      deaths: p.deaths,
      assists: p.assists,
      totalMinionsKilled: p.totalMinionsKilled,
      neutralMinionsKilled: p.neutralMinionsKilled,
      csPerMinute,
      totalDamageDealtToChampions: p.totalDamageDealtToChampions,
      damageShare,
      visionScore: p.visionScore,
      wardsPlaced: p.wardsPlaced,
      wardsKilled: p.wardsKilled,
      goldEarned: p.goldEarned,
      items,
      trinket,
      win: p.win,
      isTargetPlayer: Boolean(targetPuuid && p.puuid === targetPuuid),
    };
  });

  const buildObjectives = (teamId: 100 | 200): TeamObjectives => {
    const rawTeam = raw.info.teams.find((t) => t.teamId === teamId);
    const teamPlayers = participants.filter((p) => p.teamId === teamId);
    return {
      teamId,
      win: Boolean(rawTeam?.win ?? teamPlayers[0]?.win),
      totalKills: teamPlayers.reduce((sum, p) => sum + p.kills, 0),
      totalGold: teamPlayers.reduce((sum, p) => sum + p.goldEarned, 0),
      baronKills: rawTeam?.objectives?.baron?.kills ?? 0,
      dragonKills: rawTeam?.objectives?.dragon?.kills ?? 0,
      towerKills: rawTeam?.objectives?.tower?.kills ?? 0,
      riftHeraldKills: rawTeam?.objectives?.riftHerald?.kills ?? 0,
      voidGrubKills: rawTeam?.objectives?.horde?.kills ?? 0,
    };
  };

  const patchShort = raw.info.gameVersion.split(".").slice(0, 2).join(".");
  const queueName =
    QUEUE_LABELS_TR[raw.info.queueId] ??
    (raw.info.gameMode === "ARAM" ? "ARAM" : "Özel Oyun");

  const info: MatchDetail["info"] = {
    gameCreation: raw.info.gameCreation,
    gameDuration: raw.info.gameDuration,
    gameMode: raw.info.gameMode,
    queueId: raw.info.queueId,
    queueName,
    gameVersion: patchShort || ddragonVersion.split(".").slice(0, 2).join("."),
    playedAgo: formatPlayedAgoTr(
      raw.info.gameEndTimestamp ?? raw.info.gameCreation,
    ),
    teams: [buildObjectives(100), buildObjectives(200)],
    participants,
  };

  let timeline: MatchTimelineSummary | null = null;
  if (rawTimeline) {
    const participantsMeta: TimelineParticipantMeta[] =
      raw.info.participants.map((p, idx) => ({
        participantId: p.participantId ?? idx + 1,
        teamId: p.teamId === 200 ? 200 : 100,
        rawTeamPosition: (p.teamPosition || p.individualPosition || "").toUpperCase(),
        playerName: p.riotIdTagline
          ? `${p.riotIdGameName || p.summonerName || "Oyuncu"}#${p.riotIdTagline}`
          : p.riotIdGameName || p.summonerName || "Oyuncu",
        championName: p.championName,
        championIcon: getChampionIconUrl(p.championName, ddragonVersion),
      }));

    timeline = parseRiotTimeline({
      timelineDto: rawTimeline,
      participantsMeta,
      queueId: raw.info.queueId,
      gameMode: raw.info.gameMode,
    });
  }

  return {
    dataSource: "live",
    metadata: {
      matchId: raw.metadata.matchId,
      region,
      dataVersion: raw.metadata.dataVersion,
      participants: raw.metadata.participants,
    },
    info,
    timeline,
  };
}

export async function fetchPlayerRecentMatches(
  riotIdInput: string,
  region: ServerRegion,
  count = 5,
): Promise<{
  account: RiotAccountDto;
  matches: MatchSummary[];
  ddragonVersion: string;
}> {
  const { gameName, tagLine } = splitRiotId(riotIdInput, region);
  if (!gameName || !tagLine) {
    throw new RiotApiError(
      "Geçerli bir Riot ID gir (örneğin: DOBRO VECER#TR68).",
      400,
    );
  }

  const account = await fetchAccountByRiotId(gameName, tagLine, region);
  const matchIds = await fetchMatchIdsByPuuid(account.puuid, region, count);

  const ddragonVersion = await getLatestDdragonVersion();
  const settled = await Promise.allSettled(
    matchIds.map((id) => fetchRawMatch(id, region)),
  );

  const matches: MatchSummary[] = [];

  for (const res of settled) {
    if (res.status !== "fulfilled") continue;
    const raw = res.value;
    const player = raw.info.participants.find((p) => p.puuid === account.puuid);
    if (!player) continue;

    const teamTotalDamage = Math.max(
      1,
      raw.info.participants
        .filter((p) => p.teamId === player.teamId)
        .reduce((sum, p) => sum + p.totalDamageDealtToChampions, 0),
    );
    const totalCs = player.totalMinionsKilled + player.neutralMinionsKilled;
    const durationMin = Math.max(1, raw.info.gameDuration / 60);

    matches.push({
      matchId: raw.metadata.matchId,
      region: inferRegionFromMatchId(raw.metadata.matchId),
      queueName:
        QUEUE_LABELS_TR[raw.info.queueId] ??
        (raw.info.gameMode === "ARAM" ? "ARAM" : "Özel Oyun"),
      gameDurationSeconds: raw.info.gameDuration,
      playedAgo: formatPlayedAgoTr(
        raw.info.gameEndTimestamp ?? raw.info.gameCreation,
      ),
      win: player.win,
      playerName: `${account.gameName}#${account.tagLine}`,
      championName: player.championName,
      championDisplayName: player.championName,
      championIconUrl: getChampionIconUrl(player.championName, ddragonVersion),
      teamPosition: normalizeLaneRole(
        player.teamPosition || player.individualPosition,
        0,
      ),
      kills: player.kills,
      deaths: player.deaths,
      assists: player.assists,
      totalCs,
      csPerMinute: Number((totalCs / durationMin).toFixed(1)),
      damageShare: Number(
        ((player.totalDamageDealtToChampions / teamTotalDamage) * 100).toFixed(
          1,
        ),
      ),
      totalDamage: player.totalDamageDealtToChampions,
      mvpBadge: null,
    });
  }

  return { account, matches, ddragonVersion };
}

export async function fetchMatchDetailLive(
  matchId: string,
  targetPuuid?: string,
): Promise<MatchDetail> {
  const [matchResult, timelineResult, ddragonVersion] = await Promise.all([
    Promise.allSettled([fetchRawMatch(matchId)]).then((r) => r[0]),
    Promise.allSettled([fetchRawMatchTimeline(matchId)]).then((r) => r[0]),
    getLatestDdragonVersion(),
  ]);

  if (matchResult.status === "rejected") {
    throw matchResult.reason;
  }

  const rawTimeline =
    timelineResult.status === "fulfilled" ? timelineResult.value : null;
  const itemNames = await getTurkishItemNames(ddragonVersion);

  return mapRawMatchToDetail(
    matchResult.value,
    ddragonVersion,
    itemNames,
    targetPuuid,
    rawTimeline,
  );
}
