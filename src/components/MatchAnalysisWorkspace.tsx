"use client";

import { useState } from "react";
import { AIAnalysisPanel } from "@/components/AIAnalysisPanel";
import { GoldDiffChart } from "@/components/GoldDiffChart";
import { LaneMatchupCard } from "@/components/LaneMatchupCard";
import { MatchOverviewCards } from "@/components/MatchOverviewCards";
import { MatchScoreboard } from "@/components/MatchScoreboard";
import type {
  AIAnalysisMode,
  MatchDetail,
  ZeitnotAnalysis,
} from "@/types/match";

interface MatchAnalysisWorkspaceProps {
  match: MatchDetail;
}

export function MatchAnalysisWorkspace({ match }: MatchAnalysisWorkspaceProps) {
  const [selectedMode, setSelectedMode] = useState<AIAnalysisMode>("coach");
  const [analyses, setAnalyses] = useState<
    Partial<Record<AIAnalysisMode, ZeitnotAnalysis>>
  >({});

  const activeReport = analyses[selectedMode] ?? null;

  function handleAnalysisLoaded(mode: AIAnalysisMode, report: ZeitnotAnalysis) {
    setAnalyses((prev) => ({ ...prev, [mode]: report }));
  }

  return (
    <div className="space-y-6">
      {/* 1. Zeitnot Baba Gemini AI Analysis Panel */}
      <AIAnalysisPanel
        match={match}
        selectedMode={selectedMode}
        onSelectMode={setSelectedMode}
        analyses={analyses}
        onAnalysisLoaded={handleAnalysisLoaded}
      />

      {/* 2. Match Summary Cards */}
      <MatchOverviewCards match={match} />

      {/* 3. Recharts Gold Difference Chart */}
      <GoldDiffChart timeline={match.timeline} />

      {/* 4. 10th & 15th Minute Lane Matchups */}
      <LaneMatchupCard timeline={match.timeline} />

      {/* 5. 5v5 Scoreboard with dynamic MVP / Zayıf Halka badges */}
      <MatchScoreboard match={match} zeitnotReport={activeReport} />
    </div>
  );
}
