import type { LaneRole, ServerRegion } from "@/types/match";

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function formatKdaRatio(
  kills: number,
  deaths: number,
  assists: number,
): string {
  if (deaths === 0) {
    return "Kusursuz";
  }
  return ((kills + assists) / deaths).toFixed(2);
}

export function formatNumberTr(value: number): string {
  return new Intl.NumberFormat("tr-TR").format(Math.round(value));
}

export function formatGoldShort(gold: number): string {
  return `${(gold / 1000).toFixed(1).replace(".", ",")}k`;
}

export function getRoleLabelTr(role: LaneRole): string {
  const map: Record<LaneRole, string> = {
    TOP: "Üst Koridor",
    JUNGLE: "Orman",
    MIDDLE: "Orta Koridor",
    BOTTOM: "Alt Koridor",
    UTILITY: "Destek",
  };
  return map[role];
}

const REGION_PATH_MAP: Record<string, ServerRegion> = {
  tr: "TR1",
  tr1: "TR1",
  euw: "EUW1",
  euw1: "EUW1",
  eune: "EUN1",
  eun1: "EUN1",
  na: "NA1",
  na1: "NA1",
  kr: "KR",
};

export interface ParsedMatchInput {
  matchId: string;
  sourceLabel: string;
}

export function parseMatchInput(raw: string): ParsedMatchInput | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  // Direct Riot Match ID (e.g., TR1_1584920311, EUW1_7012345678, KR_7234567890)
  const directMatch = trimmed.match(/^(TR1|EUW1|EUN1|NA1|KR)_([0-9]{5,15})$/i);
  if (directMatch) {
    return {
      matchId: `${directMatch[1].toUpperCase()}_${directMatch[2]}`,
      sourceLabel: "Doğrudan Riot Match ID",
    };
  }

  // Check URL patterns from leagueofgraphs.com, deeplol.gg, dpm.lol
  const lowered = trimmed.toLowerCase();
  if (
    lowered.includes("leagueofgraphs.com") ||
    lowered.includes("deeplol.gg") ||
    lowered.includes("dpm.lol") ||
    lowered.startsWith("http://") ||
    lowered.startsWith("https://")
  ) {
    let sourceLabel = "Maç Bağlantısı";
    if (lowered.includes("leagueofgraphs.com")) sourceLabel = "LeagueOfGraphs";
    else if (lowered.includes("deeplol.gg")) sourceLabel = "DeepLoL";
    else if (lowered.includes("dpm.lol")) sourceLabel = "dpm.lol";

    // Look for an embedded Riot Match ID in the URL first
    const embeddedId = trimmed.match(/(TR1|EUW1|EUN1|NA1|KR)_([0-9]{5,15})/i);
    if (embeddedId) {
      return {
        matchId: `${embeddedId[1].toUpperCase()}_${embeddedId[2]}`,
        sourceLabel,
      };
    }

    // Extract region token + numeric match id from path/query
    const regionToken = trimmed.match(/\/(tr1?|euw1?|eun1?|eune|na1?|kr)\b/i);
    const numericId = trimmed.match(/\b([0-9]{7,14})\b/);
    if (numericId) {
      const region: ServerRegion = regionToken
        ? (REGION_PATH_MAP[regionToken[1].toLowerCase()] ?? "TR1")
        : "TR1";
      return {
        matchId: `${region}_${numericId[1]}`,
        sourceLabel,
      };
    }
  }

  // Fallback: sanitize alphanumeric IDs if user entered any valid-looking match token
  const sanitized = trimmed
    .replace(/^https?:\/\//i, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 48);

  if (sanitized.length < 4) {
    return null;
  }

  return {
    matchId: sanitized,
    sourceLabel: "Maç Kimliği",
  };
}
