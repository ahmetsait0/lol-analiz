"use client";

import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  BrainCircuit,
  Flame,
  Trophy,
  Target,
  Clock,
  Loader2,
  Crown,
  AlertTriangle,
  Quote,
  RefreshCw,
  Copy,
  Check,
  RotateCcw,
} from "lucide-react";
import type {
  AIAnalysisMode,
  MatchDetail,
  ZeitnotAnalysis,
  ZeitnotPlayerHighlight,
} from "@/types/match";

interface AIAnalysisPanelProps {
  match: MatchDetail;
  selectedMode: AIAnalysisMode;
  onSelectMode: (mode: AIAnalysisMode) => void;
  analyses: Partial<Record<AIAnalysisMode, ZeitnotAnalysis>>;
  onAnalysisLoaded: (mode: AIAnalysisMode, report: ZeitnotAnalysis) => void;
}

const LOADING_MESSAGES = [
  "Zeitnot Baba maçı inceliyor...",
  "Altın grafiğindeki kırılma anına bakıyor...",
  "İki takımın gizli ajanlarını tespit ediyor...",
];

function formatShareText(
  match: MatchDetail,
  report: ZeitnotAnalysis,
): string {
  const modeLabel =
    report.mode === "coach" ? "Ciddi Koç Modu" : "Roast / Kahvehane Modu";

  return [
    `👑 *Zeitnot Baba Maç Raporu* (${modeLabel})`,
    `📌 ${match.info.queueName} • ${match.metadata.matchId}`,
    ``,
    `🔥 *${report.headline}*`,
    ``,
    `⚡ *Kırılma Anı:* ${report.turningPoint}`,
    ``,
    `🔵 *Mavi Takım*`,
    `🏆 MVP: ${report.blueTeam.mvp.playerName} (${report.blueTeam.mvp.championName}) — _${report.blueTeam.mvp.tag}_`,
    `${report.blueTeam.mvp.reason}`,
    `⚠️ Zayıf Halka: ${report.blueTeam.worst.playerName} (${report.blueTeam.worst.championName}) — _${report.blueTeam.worst.tag}_`,
    `${report.blueTeam.worst.reason}`,
    ``,
    `🔴 *Kırmızı Takım*`,
    `🏆 MVP: ${report.redTeam.mvp.playerName} (${report.redTeam.mvp.championName}) — _${report.redTeam.mvp.tag}_`,
    `${report.redTeam.mvp.reason}`,
    `⚠️ Zayıf Halka: ${report.redTeam.worst.playerName} (${report.redTeam.worst.championName}) — _${report.redTeam.worst.tag}_`,
    `${report.redTeam.worst.reason}`,
    ``,
    `💬 *Zeitnot Baba:* "${report.closingNote}"`,
  ].join("\n");
}

function PlayerHighlightCard({
  teamLabel,
  variant,
  highlight,
}: {
  teamLabel: "Mavi Takım" | "Kırmızı Takım";
  variant: "mvp" | "worst";
  highlight: ZeitnotPlayerHighlight;
}) {
  const isMvp = variant === "mvp";
  const isBlue = teamLabel === "Mavi Takım";

  const cardBorder = isMvp
    ? isBlue
      ? "border-[#0AC8B9]/45 bg-gradient-to-br from-[#0E2438]/90 to-[#091428]/95"
      : "border-[#C89B3C]/50 bg-gradient-to-br from-[#1F1C2A]/90 to-[#091428]/95"
    : "border-[#E84057]/45 bg-gradient-to-br from-[#231424]/85 to-[#091428]/95";

  return (
    <article
      className={`rounded-xl border p-4 shadow-sm transition-colors ${cardBorder}`}
    >
      {/* Top row: Role label + Tag pill */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
              isMvp
                ? "border-[#C89B3C]/50 bg-[#C89B3C]/15 text-[#DFB75A]"
                : "border-[#E84057]/50 bg-[#E84057]/15 text-[#E84057]"
            }`}
          >
            {isMvp ? (
              <Trophy className="h-3.5 w-3.5" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5" />
            )}
          </span>
          <span
            className={`text-xs font-bold uppercase tracking-wide ${
              isMvp ? "text-[#DFB75A]" : "text-[#F599A6]"
            }`}
          >
            {teamLabel} — {isMvp ? "Maçın Yıldızı (MVP)" : "En Zayıf Halka"}
          </span>
        </div>

        <span
          className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
            isMvp
              ? "border-[#0AC8B9]/40 bg-[#0AC8B9]/12 text-[#0AC8B9]"
              : "border-[#E84057]/40 bg-[#E84057]/12 text-[#F599A6]"
          }`}
        >
          {highlight.tag}
        </span>
      </div>

      {/* Player & Champion */}
      <div className="mt-3 flex flex-wrap items-baseline gap-2">
        <h4 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[#F0E6D2]">
          {highlight.playerName}
        </h4>
        <span className="rounded border border-[#1E2D44] bg-[#0F1D33] px-2 py-0.5 text-xs font-semibold text-[#C89B3C]">
          {highlight.championName}
        </span>
      </div>

      {/* Reason */}
      <p className="mt-2 text-sm leading-relaxed text-[#D8D0BE]">
        {highlight.reason}
      </p>
    </article>
  );
}

export function AIAnalysisPanel({
  match,
  selectedMode,
  onSelectMode,
  analyses,
  onAnalysisLoaded,
}: AIAnalysisPanelProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    if (!isLoading) return;
    const interval = setInterval(() => {
      setLoadingMsgIdx((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 1500);
    return () => clearInterval(interval);
  }, [isLoading]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const activeReport = analyses[selectedMode] ?? null;

  async function runGeminiAnalysis(
    mode: AIAnalysisMode,
    forceRefresh = false,
  ) {
    const reqId = ++requestSeqRef.current;
    setIsLoading(true);
    setLoadingMsgIdx(0);
    setError(null);
    setCopied(false);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ match, mode, forceRefresh }),
      });

      const rawText = await res.text();
      let data: { analysis?: ZeitnotAnalysis; error?: string } | null = null;
      if (rawText) {
        try {
          data = JSON.parse(rawText) as {
            analysis?: ZeitnotAnalysis;
            error?: string;
          };
        } catch {
          data = null;
        }
      }

      if (reqId !== requestSeqRef.current) return;

      if (!res.ok) {
        if (data?.error) {
          setError(data.error);
        } else if (res.status === 504) {
          setError(
            "Analiz isteği sunucu zaman aşımına uğradı (504). Lütfen tekrar dene.",
          );
        } else {
          setError(
            `Sunucu beklenmeyen bir yanıt döndürdü (HTTP ${res.status}). Lütfen tekrar dene.`,
          );
        }
        return;
      }

      if (!data?.analysis) {
        setError("Zeitnot Baba yanıtı çözümlenemedi. Lütfen tekrar dene.");
        return;
      }

      onAnalysisLoaded(mode, data.analysis);
    } catch {
      if (reqId !== requestSeqRef.current) return;
      setError(
        "Sunucuya bağlanırken bir ağ hatası oluştu. İnternet bağlantını kontrol edip tekrar dene.",
      );
    } finally {
      if (reqId === requestSeqRef.current) {
        setIsLoading(false);
      }
    }
  }

  function handleModeChange(mode: AIAnalysisMode) {
    setError(null);
    setCopied(false);
    onSelectMode(mode);
  }

  async function handleCopySummary() {
    if (!activeReport) return;
    const text = formatShareText(match, activeReport);

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }

    setCopied(true);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopied(false);
    }, 2000);
  }

  return (
    <section
      aria-labelledby="ai-panel-heading"
      className="hextech-gold-frame relative overflow-hidden rounded-2xl p-5 sm:p-6"
    >
      {/* Subtle top gold highlight line */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C89B3C]/80 to-transparent"
      />

      {/* Header + Controls */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#C89B3C]/50 bg-[#091428] text-[#C89B3C]">
              <Crown className="h-4.5 w-4.5" />
            </span>
            <h2
              id="ai-panel-heading"
              className="font-[family-name:var(--font-display)] text-lg font-extrabold tracking-tight text-[#F0E6D2] sm:text-xl"
            >
              Zeitnot Baba Maç Raporu
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#C89B3C]/45 bg-[#C89B3C]/15 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[#DFB75A]">
              <Sparkles className="h-3 w-3" />
              <span>AI Koç</span>
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[#8C9AB0] sm:text-sm">
            İster Ciddi Koç modunda mikro/makro hataları dinle, ister Roast /
            Kahvehane modunda gizli ajanları ortaya çıkar.
          </p>
        </div>

        {/* Mode Toggle + Primary CTA */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div
            role="group"
            aria-label="Zeitnot Baba Analiz Modu"
            className="grid grid-cols-2 gap-1 rounded-xl border border-[#1E2D44] bg-[#091428]/90 p-1"
          >
            <button
              id="ai-mode-coach"
              type="button"
              disabled={isLoading}
              onClick={() => handleModeChange("coach")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all sm:text-sm ${
                isLoading ? "cursor-not-allowed opacity-70" : "cursor-pointer"
              } ${
                selectedMode === "coach"
                  ? "border border-[#0AC8B9]/40 bg-[#0F2A3A] text-[#0AC8B9] shadow-sm"
                  : "border border-transparent text-[#8C9AB0] hover:text-[#F0E6D2]"
              }`}
            >
              <BrainCircuit className="h-3.5 w-3.5 shrink-0" />
              <span>Ciddi Koç Modu</span>
            </button>

            <button
              id="ai-mode-roast"
              type="button"
              disabled={isLoading}
              onClick={() => handleModeChange("roast")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all sm:text-sm ${
                isLoading ? "cursor-not-allowed opacity-70" : "cursor-pointer"
              } ${
                selectedMode === "roast"
                  ? "border border-[#E84057]/45 bg-[#2A1423] text-[#F599A6] shadow-sm"
                  : "border border-transparent text-[#8C9AB0] hover:text-[#F0E6D2]"
              }`}
            >
              <Flame className="h-3.5 w-3.5 shrink-0" />
              <span>Roast / Kahvehane Modu</span>
            </button>
          </div>

          <button
            id="ai-analyze-btn"
            type="button"
            disabled={isLoading}
            onClick={() => runGeminiAnalysis(selectedMode, false)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C89B3C] to-[#DFB75A] px-5 text-sm font-extrabold text-[#091428] shadow-lg shadow-[#C89B3C]/15 transition-all hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-75 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Zeitnot Baba Yorumluyor...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Zeitnot Baba&apos;ya Yorumlat</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Dynamic Rotating Loading State */}
      {isLoading && (
        <div
          id="ai-loading-box"
          role="status"
          aria-live="polite"
          className="mt-6 rounded-xl border border-[#C89B3C]/30 bg-[#091428]/85 p-5"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#C89B3C]/45 bg-[#142540]">
              <Loader2 className="h-5 w-5 animate-spin text-[#C89B3C]" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#F0E6D2]">
                {LOADING_MESSAGES[loadingMsgIdx]}
              </p>
              <p className="mt-0.5 text-xs text-[#8C9AB0]">
                {selectedMode === "coach"
                  ? "Ciddi Koç Modu • Mikro/makro hatalar ve koridor metrikleri okunuyor."
                  : "Roast / Kahvehane Modu • Gizli ajanlar ve istatistik bahaneleri derleniyor."}
              </p>
            </div>
          </div>
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#1E2D44]">
            <div className="h-full w-2/3 animate-pulse rounded-full bg-gradient-to-r from-[#C89B3C] via-[#DFB75A] to-[#0AC8B9]" />
          </div>
        </div>
      )}

      {/* Error Box with Retry */}
      {!isLoading && error && (
        <div
          id="ai-error-box"
          role="alert"
          className="mt-6 flex flex-col gap-4 rounded-xl border border-[#E84057]/50 bg-[#E84057]/10 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E84057]" />
            <div>
              <div className="text-sm font-bold text-[#F599A6]">
                Zeitnot Baba Raporu Oluşturulamadı
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#F0E6D2] sm:text-sm">
                {error}
              </p>
            </div>
          </div>

          <button
            id="ai-retry-btn"
            type="button"
            onClick={() => runGeminiAnalysis(selectedMode, false)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#E84057]/60 bg-[#091428]/90 px-4 py-2 text-xs font-bold text-[#F599A6] transition-colors hover:bg-[#E84057] hover:text-[#091428] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Tekrar Dene</span>
          </button>
        </div>
      )}

      {/* Report Output */}
      {!isLoading && !error && activeReport && (
        <div
          id="ai-analysis-result"
          className="mt-6 space-y-6 rounded-xl border border-[#1E2D44] bg-[#091428]/85 p-5 sm:p-6"
        >
          {/* Headline, Active Mode Badge & Share/Refresh Buttons */}
          <div className="flex flex-col gap-3 border-b border-[#1E2D44] pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-bold ${
                    activeReport.mode === "coach"
                      ? "border-[#0AC8B9]/40 bg-[#0AC8B9]/10 text-[#0AC8B9]"
                      : "border-[#E84057]/40 bg-[#E84057]/10 text-[#F599A6]"
                  }`}
                >
                  {activeReport.mode === "coach" ? (
                    <BrainCircuit className="h-3.5 w-3.5" />
                  ) : (
                    <Flame className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {activeReport.mode === "coach"
                      ? "Ciddi Koç Modu"
                      : "Roast / Kahvehane Modu"}
                  </span>
                </span>
                <span className="rounded-md border border-[#C89B3C]/35 bg-[#C89B3C]/10 px-2.5 py-0.5 text-xs font-semibold text-[#DFB75A]">
                  Gemini Flash • Zeitnot Baba
                </span>
              </div>

              <h3 className="font-[family-name:var(--font-display)] text-base font-bold leading-snug text-[#F0E6D2] sm:text-lg">
                {activeReport.headline}
              </h3>
            </div>

            {/* Action buttons: Copy Summary & Refresh */}
            <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
              <button
                id="ai-copy-summary-btn"
                type="button"
                onClick={handleCopySummary}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  copied
                    ? "border-[#0AC8B9]/50 bg-[#0AC8B9]/15 text-[#0AC8B9]"
                    : "border-[#1E2D44] bg-[#0F1D33] text-[#F0E6D2] hover:border-[#C89B3C]/60 hover:text-[#DFB75A]"
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Kopyalandı!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Özeti Kopyala</span>
                  </>
                )}
              </button>

              <button
                id="ai-refresh-btn"
                type="button"
                onClick={() => runGeminiAnalysis(selectedMode, true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E2D44] bg-[#0F1D33] px-3 py-1.5 text-xs font-bold text-[#8C9AB0] transition-colors hover:border-[#C89B3C]/60 hover:text-[#DFB75A] cursor-pointer"
                title="Önbelleği atlayıp Zeitnot Baba'dan yeni yorum al"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Yeniden Yorumlat</span>
              </button>
            </div>
          </div>

          {/* Summary & Turning Point */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#1E2D44] bg-[#0F1D33]/75 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C89B3C]">
                <Target className="h-4 w-4" />
                <span>Maçın Özeti</span>
              </div>
              <p className="text-sm leading-relaxed text-[#D8D0BE]">
                {activeReport.summary}
              </p>
            </div>

            <div className="rounded-xl border border-[#1E2D44] bg-[#0F1D33]/75 p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0AC8B9]">
                <Clock className="h-4 w-4" />
                <span>Kırılma Anı</span>
              </div>
              <p className="text-sm leading-relaxed text-[#D8D0BE]">
                {activeReport.turningPoint}
              </p>
            </div>
          </div>

          {/* İki Takım Performans Karnesi (4 Player Cards) */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[#F0E6D2]">
                İki Takım Performans Karnesi
              </h3>
              <span className="text-xs text-[#8C9AB0]">
                Seçilen oyuncular aşağıdaki 5v5 skor tablosunda otomatik
                işaretlendi.
              </span>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              {/* Left Column: Blue Team */}
              <div className="space-y-3 rounded-xl border border-[#0AC8B9]/20 bg-[#0F1D33]/40 p-3.5">
                <div className="flex items-center justify-between border-b border-[#0AC8B9]/20 pb-2">
                  <span className="font-[family-name:var(--font-display)] text-sm font-extrabold text-[#0AC8B9]">
                    Mavi Takım Karnesi
                  </span>
                  <span className="text-[11px] font-medium text-[#8C9AB0]">
                    MVP &amp; En Zayıf Halka
                  </span>
                </div>
                <PlayerHighlightCard
                  teamLabel="Mavi Takım"
                  variant="mvp"
                  highlight={activeReport.blueTeam.mvp}
                />
                <PlayerHighlightCard
                  teamLabel="Mavi Takım"
                  variant="worst"
                  highlight={activeReport.blueTeam.worst}
                />
              </div>

              {/* Right Column: Red Team */}
              <div className="space-y-3 rounded-xl border border-[#E84057]/20 bg-[#0F1D33]/40 p-3.5">
                <div className="flex items-center justify-between border-b border-[#E84057]/20 pb-2">
                  <span className="font-[family-name:var(--font-display)] text-sm font-extrabold text-[#E84057]">
                    Kırmızı Takım Karnesi
                  </span>
                  <span className="text-[11px] font-medium text-[#8C9AB0]">
                    MVP &amp; En Zayıf Halka
                  </span>
                </div>
                <PlayerHighlightCard
                  teamLabel="Kırmızı Takım"
                  variant="mvp"
                  highlight={activeReport.redTeam.mvp}
                />
                <PlayerHighlightCard
                  teamLabel="Kırmızı Takım"
                  variant="worst"
                  highlight={activeReport.redTeam.worst}
                />
              </div>
            </div>
          </div>

          {/* Closing Note */}
          <div className="flex items-start gap-3 rounded-xl border border-[#C89B3C]/35 bg-[#C89B3C]/10 p-4">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#C89B3C]/45 bg-[#091428] text-[#DFB75A]">
              <Quote className="h-4 w-4" />
            </span>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#DFB75A]">
                Zeitnot Baba&apos;nın Kapanış Sözü
              </div>
              <p className="mt-1 text-sm font-medium leading-relaxed text-[#F0E6D2]">
                {activeReport.closingNote}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
