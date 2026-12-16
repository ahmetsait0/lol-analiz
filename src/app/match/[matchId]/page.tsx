import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Info, Hash, Radio } from "lucide-react";
import { MatchAnalysisWorkspace } from "@/components/MatchAnalysisWorkspace";
import { getMatchDetailById, MOCK_MATCH_DETAILS } from "@/lib/mockData";
import { fetchMatchDetailLive, RiotApiError } from "@/lib/riotApi";

export const metadata: Metadata = {
  title: "Maç Analizi | LoL Maç Analizörü",
  description:
    "Detaylı 5v5 League of Legends maç istatistikleri, hasar dağılımı, görüş skoru ve Zeitnot Baba yapay zeka yorumu.",
};

async function MatchAnalysisContent({
  params,
  searchParams,
}: {
  params: Promise<{ matchId: string }>;
  searchParams: Promise<{ puuid?: string }>;
}) {
  const { matchId } = await params;
  const { puuid } = await searchParams;
  const decodedId = decodeURIComponent(matchId).trim();

  const isBuiltInMock =
    decodedId.toLowerCase().startsWith("demo-") ||
    Object.keys(MOCK_MATCH_DETAILS).some(
      (key) => key.toLowerCase() === decodedId.toLowerCase(),
    );

  let liveErrorMessage: string | null = null;
  let resolvedMatch = null;
  let isFallback = false;
  let requestedId = decodedId;

  if (!isBuiltInMock) {
    try {
      resolvedMatch = await fetchMatchDetailLive(decodedId, puuid);
    } catch (error) {
      liveErrorMessage =
        error instanceof RiotApiError
          ? error.message
          : "Riot API'den maç verisi alınamadı.";
    }
  }

  if (!resolvedMatch) {
    const mockLookup = getMatchDetailById(decodedId);
    resolvedMatch = mockLookup.match;
    isFallback = mockLookup.isFallback;
    requestedId = mockLookup.requestedId;
  }

  const isLive = resolvedMatch.dataSource === "live";
  const blueWin = resolvedMatch.info.teams[0].win;

  return (
    <div className="space-y-6">
      {/* Top match header */}
      <div className="flex flex-col gap-4 border-b border-[#1E2D44]/80 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Link
            id="back-to-home-link"
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C89B3C] transition-colors hover:text-[#DFB75A] sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Ana Sayfaya Dön</span>
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight text-[#F0E6D2] sm:text-3xl">
              Maç Sonrası Analiz
            </h1>
            <span
              className={`rounded-md border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${
                blueWin
                  ? "border-[#0AC8B9]/40 bg-[#0AC8B9]/15 text-[#0AC8B9]"
                  : "border-[#E84057]/40 bg-[#E84057]/15 text-[#E84057]"
              }`}
            >
              {blueWin ? "Mavi Takım Galibiyeti" : "Kırmızı Takım Galibiyeti"}
            </span>
            {isLive && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0AC8B9]/40 bg-[#0AC8B9]/12 px-2.5 py-0.5 text-xs font-bold text-[#0AC8B9]">
                <Radio className="h-3 w-3" />
                <span>Canlı Riot API</span>
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E2D44] bg-[#0F1D33] px-3 py-1.5 font-mono text-[#F0E6D2]">
            <Hash className="h-3.5 w-3.5 text-[#C89B3C]" />
            {resolvedMatch.metadata.matchId}
          </span>
          <span className="rounded-lg border border-[#1E2D44] bg-[#0F1D33] px-3 py-1.5 font-semibold text-[#8C9AB0]">
            {resolvedMatch.metadata.region}
          </span>
        </div>
      </div>

      {(isFallback || liveErrorMessage) && !isLive && (
        <div
          role="note"
          className="flex items-start gap-3 rounded-xl border border-[#C89B3C]/35 bg-[#C89B3C]/10 px-4 py-3 text-xs leading-relaxed text-[#F0E6D2] sm:text-sm"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C89B3C]" />
          <p>
            <strong className="font-semibold text-[#DFB75A]">
              {liveErrorMessage
                ? "Riot API Uyarısı (Örnek Veri Gösteriliyor):"
                : "Örnek Veri Önizlemesi:"}
            </strong>{" "}
            {liveErrorMessage ? (
              <span>{liveErrorMessage}</span>
            ) : (
              <>
                Girdiğin{" "}
                <span className="font-mono text-[#DFB75A]">{requestedId}</span>{" "}
                maç kimliği için canlı veri yerine örnek 5v5 maç verileri
                gösterilmektedir.
              </>
            )}
          </p>
        </div>
      )}

      <MatchAnalysisWorkspace match={resolvedMatch} />
    </div>
  );
}

function MatchPageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-16 rounded-xl bg-[#0F1D33]/70" />
      <div className="h-40 rounded-2xl bg-[#0F1D33]/70" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="h-28 rounded-xl bg-[#0F1D33]/70" />
        <div className="h-28 rounded-xl bg-[#0F1D33]/70" />
        <div className="h-28 rounded-xl bg-[#0F1D33]/70" />
      </div>
      <div className="h-72 rounded-2xl bg-[#0F1D33]/70" />
    </div>
  );
}

export default function MatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ matchId: string }>;
  searchParams: Promise<{ puuid?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pt-10">
      <Suspense fallback={<MatchPageSkeleton />}>
        <MatchAnalysisContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
