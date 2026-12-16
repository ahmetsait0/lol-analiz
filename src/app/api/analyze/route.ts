import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { buildMatchDigest, getZeitnotSystemPrompt } from "@/lib/zeitnotPrompt";
import type {
  AIAnalysisMode,
  MatchDetail,
  PlayerStats,
  ZeitnotAnalysis,
  ZeitnotPlayerHighlight,
} from "@/types/match";

const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_CACHE_ENTRIES = 100;

interface CacheEntry {
  data: ZeitnotAnalysis;
  expiresAt: number;
}

const analysisCache = new Map<string, CacheEntry>();

function pruneCache() {
  const now = Date.now();
  for (const [key, entry] of analysisCache.entries()) {
    if (entry.expiresAt <= now) {
      analysisCache.delete(key);
    }
  }
  while (analysisCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = analysisCache.keys().next().value;
    if (!oldestKey) break;
    analysisCache.delete(oldestKey);
  }
}

const HIGHLIGHT_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    playerName: { type: Type.STRING },
    championName: { type: Type.STRING },
    tag: { type: Type.STRING },
    reason: { type: Type.STRING },
  },
  required: ["playerName", "championName", "tag", "reason"],
};

const TEAM_EVAL_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    mvp: HIGHLIGHT_SCHEMA,
    worst: HIGHLIGHT_SCHEMA,
  },
  required: ["mvp", "worst"],
};

const ZEITNOT_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    mode: { type: Type.STRING, enum: ["coach", "roast"] },
    headline: { type: Type.STRING },
    summary: { type: Type.STRING },
    turningPoint: { type: Type.STRING },
    blueTeam: TEAM_EVAL_SCHEMA,
    redTeam: TEAM_EVAL_SCHEMA,
    closingNote: { type: Type.STRING },
  },
  required: [
    "mode",
    "headline",
    "summary",
    "turningPoint",
    "blueTeam",
    "redTeam",
    "closingNote",
  ],
};

function exactPlayerLabel(player: PlayerStats): string {
  return player.riotIdTagline
    ? `${player.riotIdGameName}#${player.riotIdTagline}`
    : player.riotIdGameName;
}

function findTeamPlayer(
  teamPlayers: PlayerStats[],
  highlight: ZeitnotPlayerHighlight,
  excludePuuid?: string,
): PlayerStats | undefined {
  const candidates = excludePuuid
    ? teamPlayers.filter((p) => p.puuid !== excludePuuid)
    : teamPlayers;

  const targetName = (highlight.playerName ?? "").trim().toLowerCase();
  const targetChamp = (highlight.championName ?? "").trim().toLowerCase();

  // 1. Exact full Riot ID or gameName match
  const byFullOrGameName = candidates.find((p) => {
    const full = exactPlayerLabel(p).toLowerCase();
    return (
      full === targetName ||
      p.riotIdGameName.toLowerCase() === targetName ||
      (targetName.includes("#") &&
        p.riotIdGameName.toLowerCase() === targetName.split("#")[0]?.trim())
    );
  });
  if (byFullOrGameName) return byFullOrGameName;

  // 2. Fallback by championName within that team
  const byChampion = candidates.find(
    (p) =>
      p.championDisplayName.toLowerCase() === targetChamp ||
      p.championName.toLowerCase() === targetChamp,
  );
  if (byChampion) return byChampion;

  return candidates[0];
}

function normalizeTeamEvaluation(
  teamPlayers: PlayerStats[],
  rawEval: { mvp: ZeitnotPlayerHighlight; worst: ZeitnotPlayerHighlight },
): { mvp: ZeitnotPlayerHighlight; worst: ZeitnotPlayerHighlight } {
  if (teamPlayers.length === 0) return rawEval;

  const mvpPlayer = findTeamPlayer(teamPlayers, rawEval.mvp) ?? teamPlayers[0];
  const worstPlayer =
    findTeamPlayer(teamPlayers, rawEval.worst, mvpPlayer.puuid) ??
    teamPlayers.find((p) => p.puuid !== mvpPlayer.puuid) ??
    mvpPlayer;

  return {
    mvp: {
      ...rawEval.mvp,
      playerName: exactPlayerLabel(mvpPlayer),
      championName: mvpPlayer.championDisplayName,
    },
    worst: {
      ...rawEval.worst,
      playerName: exactPlayerLabel(worstPlayer),
      championName: worstPlayer.championDisplayName,
    },
  };
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY tanımlı değil. .env.local dosyasına Gemini API anahtarınızı ekleyip sunucuyu yeniden başlatın.",
      },
      { status: 500 },
    );
  }

  let body: {
    match?: MatchDetail;
    mode?: AIAnalysisMode;
    forceRefresh?: boolean;
  };
  try {
    body = (await request.json()) as {
      match?: MatchDetail;
      mode?: AIAnalysisMode;
      forceRefresh?: boolean;
    };
  } catch {
    return NextResponse.json(
      { error: "Geçersiz istek gövdesi gönderildi." },
      { status: 400 },
    );
  }

  const { match, mode, forceRefresh = false } = body;
  if (
    !match ||
    !match.metadata?.matchId ||
    !Array.isArray(match.info?.participants) ||
    match.info.participants.length === 0 ||
    (mode !== "coach" && mode !== "roast")
  ) {
    return NextResponse.json(
      { error: "Geçerli maç verisi ve analiz modu ('coach' veya 'roast') gereklidir." },
      { status: 400 },
    );
  }

  const cacheKey = `${match.metadata.matchId}:${mode}`;
  if (!forceRefresh) {
    const cached = analysisCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return NextResponse.json(
        { analysis: cached.data, cached: true },
        { status: 200 },
      );
    }
  }

  const matchDigest = buildMatchDigest(match);
  const systemInstruction = getZeitnotSystemPrompt(mode);

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Aşağıdaki League of Legends maç özetini analiz et ve istenen JSON formatında yanıt ver:\n\n${matchDigest}`,
      config: {
        systemInstruction,
        temperature: mode === "coach" ? 0.4 : 0.85,
        responseMimeType: "application/json",
        responseSchema: ZEITNOT_RESPONSE_SCHEMA,
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      return NextResponse.json(
        {
          error:
            "Gemini API boş yanıt döndürdü. Lütfen birkaç saniye sonra tekrar deneyin.",
        },
        { status: 502 },
      );
    }

    let parsed: ZeitnotAnalysis;
    try {
      parsed = JSON.parse(rawText) as ZeitnotAnalysis;
    } catch {
      return NextResponse.json(
        {
          error:
            "Yapay zeka yanıtı beklenen JSON formatında ayrıştırılamadı. Tekrar deneyin.",
        },
        { status: 502 },
      );
    }

    const bluePlayers = match.info.participants.filter((p) => p.teamId === 100);
    const redPlayers = match.info.participants.filter((p) => p.teamId === 200);

    const normalized: ZeitnotAnalysis = {
      mode,
      headline: parsed.headline,
      summary: parsed.summary,
      turningPoint: parsed.turningPoint,
      blueTeam: normalizeTeamEvaluation(bluePlayers, parsed.blueTeam),
      redTeam: normalizeTeamEvaluation(redPlayers, parsed.redTeam),
      closingNote: parsed.closingNote,
    };

    pruneCache();
    analysisCache.set(cacheKey, {
      data: normalized,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return NextResponse.json(
      { analysis: normalized, cached: false },
      { status: 200 },
    );
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    const lowerMsg = errMsg.toLowerCase();

    if (
      lowerMsg.includes("429") ||
      lowerMsg.includes("quota") ||
      lowerMsg.includes("resource_exhausted")
    ) {
      return NextResponse.json(
        {
          error:
            "Gemini API istek kotası aşıldı (429). Kısa bir süre bekleyip tekrar deneyin.",
        },
        { status: 429 },
      );
    }

    if (
      lowerMsg.includes("401") ||
      lowerMsg.includes("403") ||
      lowerMsg.includes("api_key_invalid") ||
      lowerMsg.includes("api key not valid")
    ) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY geçersiz veya yetkisiz görünüyor. .env.local dosyasındaki anahtarı kontrol edip sunucuyu yeniden başlatın.",
        },
        { status: 401 },
      );
    }

    return NextResponse.json(
      {
        error:
          "Gemini API ile bağlantı kurulurken bir hata oluştu. Lütfen tekrar deneyin.",
      },
      { status: 502 },
    );
  }
}
