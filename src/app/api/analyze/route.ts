import { NextRequest, NextResponse } from "next/server";
import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type Schema,
} from "@google/genai";
import { buildMatchDigest, getZeitnotSystemPrompt } from "@/lib/zeitnotPrompt";
import type {
  AIAnalysisMode,
  MatchDetail,
  PlayerStats,
  ZeitnotAnalysis,
  ZeitnotPlayerHighlight,
} from "@/types/match";

export const maxDuration = 60;

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_GEMINI_MODEL = "gemini-3.8-flash";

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

function isHighlightRecord(value: unknown): value is ZeitnotPlayerHighlight {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.playerName === "string" &&
    typeof record.championName === "string" &&
    typeof record.tag === "string" &&
    typeof record.reason === "string"
  );
}

function isValidZeitnotPayload(value: unknown): value is ZeitnotAnalysis {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  if (
    typeof record.headline !== "string" ||
    typeof record.summary !== "string" ||
    typeof record.turningPoint !== "string" ||
    typeof record.closingNote !== "string"
  ) {
    return false;
  }

  const blueTeam = record.blueTeam as Record<string, unknown> | undefined;
  const redTeam = record.redTeam as Record<string, unknown> | undefined;

  return Boolean(
    blueTeam &&
      redTeam &&
      isHighlightRecord(blueTeam.mvp) &&
      isHighlightRecord(blueTeam.worst) &&
      isHighlightRecord(redTeam.mvp) &&
      isHighlightRecord(redTeam.worst),
  );
}

function getErrorStatus(error: unknown): number | null {
  if (error && typeof error === "object" && "status" in error) {
    const rawStatus = (error as { status?: unknown }).status;
    if (typeof rawStatus === "number" && Number.isFinite(rawStatus)) {
      return rawStatus;
    }
  }
  return null;
}

function extractSafeErrorDetail(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  let formatted = raw;

  const firstBrace = raw.indexOf("{");
  const lastBrace = raw.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const jsonCandidate = raw.slice(firstBrace, lastBrace + 1);
    try {
      const parsed = JSON.parse(jsonCandidate) as {
        error?: { code?: number | string; message?: string; status?: string };
        message?: string;
        status?: string;
        code?: number | string;
      };
      const inner = parsed.error ?? parsed;
      const parts: string[] = [];
      if (inner.status) parts.push(String(inner.status));
      if (inner.code) parts.push(String(inner.code));
      const tag = parts.length > 0 ? `[${parts.join("/")}] ` : "";
      const msg = inner.message ? String(inner.message) : "";
      if (tag || msg) {
        formatted = `${tag}${msg}`.trim();
      }
    } catch {
      // Keep original string if inner JSON cannot be parsed cleanly
    }
  }

  const sanitized = formatted
    .replace(/AIza[A-Za-z0-9_-]{8,}/g, "[REDACTED]")
    .replace(/([?&]key=|apikey=)[^&\s"']+/gi, "$1[REDACTED]")
    .replace(/\s+/g, " ")
    .trim();

  if (sanitized.length > 220) {
    return `${sanitized.slice(0, 217)}...`;
  }
  return sanitized;
}

export async function POST(request: NextRequest) {
  const rawApiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  const apiKey = rawApiKey.replace(/^["']|["']$/g, "").trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY tanımlı değil. .env.local dosyasına veya Vercel Environment Variables (Production) alanına Gemini API anahtarınızı ekleyip sunucuyu yeniden başlatın / Redeploy yapın.",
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
  const configuredModel = process.env.GEMINI_MODEL?.trim();
  const primaryModel = configuredModel || DEFAULT_GEMINI_MODEL;
  let usedModel = primaryModel;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const promptContents = `Aşağıdaki League of Legends maç özetini analiz et ve istenen JSON formatında yanıt ver:\n\n${matchDigest}`;

    const requestAnalysis = async (model: string) => {
      const config: {
        systemInstruction: string;
        responseMimeType: string;
        responseSchema: Schema;
        thinkingConfig?: { thinkingLevel: ThinkingLevel };
      } = {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: ZEITNOT_RESPONSE_SCHEMA,
      };

      if (!model.startsWith("gemini-2.")) {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      }

      return ai.models.generateContent({
        model,
        contents: promptContents,
        config,
      });
    };

    let response;
    try {
      response = await requestAnalysis(primaryModel);
    } catch (primaryError) {
      const primaryStatus = getErrorStatus(primaryError);
      const primaryDetail = extractSafeErrorDetail(primaryError).toLowerCase();
      const isModelNotFound =
        primaryStatus === 404 ||
        primaryDetail.includes("404") ||
        primaryDetail.includes("not_found") ||
        primaryDetail.includes("unsupported model") ||
        primaryDetail.includes("is not found");

      if (!configuredModel && isModelNotFound) {
        usedModel = FALLBACK_GEMINI_MODEL;
        response = await requestAnalysis(FALLBACK_GEMINI_MODEL);
      } else {
        throw primaryError;
      }
    }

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

    const cleanedText = rawText
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let parsed: unknown;
    try {
      parsed = JSON.parse(cleanedText);
    } catch {
      return NextResponse.json(
        {
          error:
            "Yapay zeka yanıtı beklenen JSON formatında ayrıştırılamadı. Tekrar deneyin.",
        },
        { status: 502 },
      );
    }

    if (!isValidZeitnotPayload(parsed)) {
      return NextResponse.json(
        {
          error:
            "Yapay zeka yanıtı eksik alanlarla döndü. Lütfen tekrar deneyin.",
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
      { analysis: normalized, cached: false, model: usedModel },
      { status: 200 },
    );
  } catch (error) {
    const status = getErrorStatus(error);
    const detail = extractSafeErrorDetail(error);
    const lowerDetail = detail.toLowerCase();

    console.error("[/api/analyze] Gemini API error:", {
      model: usedModel,
      status,
      detail,
    });

    if (
      status === 429 ||
      lowerDetail.includes("429") ||
      lowerDetail.includes("quota") ||
      lowerDetail.includes("resource_exhausted")
    ) {
      return NextResponse.json(
        {
          error: `Gemini API istek kotası veya dakika limiti aşıldı (429). Kısa bir süre bekleyip tekrar deneyin.${detail ? ` (${detail})` : ""}`,
        },
        { status: 429 },
      );
    }

    if (
      status === 401 ||
      status === 403 ||
      lowerDetail.includes("401") ||
      lowerDetail.includes("403") ||
      lowerDetail.includes("api_key_invalid") ||
      lowerDetail.includes("api key not valid") ||
      lowerDetail.includes("permission_denied")
    ) {
      return NextResponse.json(
        {
          error: `GEMINI_API_KEY geçersiz veya yetkisiz görünüyor (401/403). Google AI Studio anahtarınızı kontrol edin; Vercel'de yeni eklediyseniz Redeploy yapmayı unutmayın.${detail ? ` Detay: ${detail}` : ""}`,
        },
        { status: 401 },
      );
    }

    if (
      status === 404 ||
      lowerDetail.includes("404") ||
      lowerDetail.includes("not_found")
    ) {
      return NextResponse.json(
        {
          error: `Seçili Gemini modeli (${usedModel}) bu API anahtarı için bulunamadı (404).${detail ? ` Detay: ${detail}` : ""}`,
        },
        { status: 502 },
      );
    }

    if (
      status === 400 ||
      lowerDetail.includes("400") ||
      lowerDetail.includes("invalid_argument") ||
      lowerDetail.includes("failed_precondition")
    ) {
      return NextResponse.json(
        {
          error: `Gemini API isteği kabul etmedi (400). Bölge veya parametre kısıtı olabilir.${detail ? ` Detay: ${detail}` : ""}`,
        },
        { status: 400 },
      );
    }

    if (
      status === 503 ||
      lowerDetail.includes("503") ||
      lowerDetail.includes("unavailable") ||
      lowerDetail.includes("overloaded")
    ) {
      return NextResponse.json(
        {
          error:
            "Gemini sunucuları şu an yoğun (503). Birkaç saniye sonra tekrar deneyin.",
        },
        { status: 503 },
      );
    }

    return NextResponse.json(
      {
        error: `Gemini API hatası: ${detail || "Bağlantı kurulurken beklenmeyen bir hata oluştu. Lütfen tekrar deneyin."}`,
      },
      { status: 502 },
    );
  }
}
