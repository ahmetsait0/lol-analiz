"use client";

import { useState } from "react";
import { SearchCard } from "@/components/SearchCard";
import { RecentMatchList } from "@/components/RecentMatchList";
import { MOCK_MATCH_SUMMARIES } from "@/lib/mockData";
import type { MatchSummary, ServerRegion } from "@/types/match";

interface LivePlayerState {
  riotId: string;
  region: ServerRegion;
  puuid: string;
  matches: MatchSummary[];
}

export function HomeWorkspace() {
  const [liveState, setLiveState] = useState<LivePlayerState | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  async function handlePlayerSearch(params: {
    region: ServerRegion;
    riotId: string;
  }) {
    setIsSearching(true);
    setApiError(null);

    try {
      const url = `/api/riot/player?region=${encodeURIComponent(params.region)}&riotId=${encodeURIComponent(params.riotId)}`;
      const res = await fetch(url);
      const data = (await res.json()) as {
        account?: { puuid: string; gameName: string; tagLine: string };
        matches?: MatchSummary[];
        error?: string;
      };

      if (!res.ok || !data.account) {
        setApiError(
          data.error ?? "Riot API üzerinden oyuncu bilgileri alınamadı.",
        );
        return;
      }

      setLiveState({
        riotId: `${data.account.gameName}#${data.account.tagLine}`,
        region: params.region,
        puuid: data.account.puuid,
        matches: data.matches ?? [],
      });
    } catch {
      setApiError(
        "Riot API sunucusuna bağlanırken ağ hatası oluştu. Lütfen tekrar dene.",
      );
    } finally {
      setIsSearching(false);
    }
  }

  return (
    <div className="space-y-10">
      <SearchCard
        onPlayerSearch={handlePlayerSearch}
        isSearching={isSearching}
        apiError={apiError}
        onClearApiError={() => setApiError(null)}
      />
      <RecentMatchList
        matches={liveState ? liveState.matches : MOCK_MATCH_SUMMARIES}
        searchedPlayer={
          liveState
            ? {
                riotId: liveState.riotId,
                region: liveState.region,
                puuid: liveState.puuid,
                isLive: true,
              }
            : null
        }
        onResetSearch={() => {
          setLiveState(null);
          setApiError(null);
        }}
      />
    </div>
  );
}
