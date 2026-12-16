import { NextRequest, NextResponse } from "next/server";
import { fetchPlayerRecentMatches, RiotApiError } from "@/lib/riotApi";
import type { ServerRegion } from "@/types/match";

const VALID_REGIONS = new Set<ServerRegion>([
  "TR1",
  "EUW1",
  "EUN1",
  "NA1",
  "KR",
]);

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const rawRiotId = searchParams.get("riotId") ?? "";
  const rawRegion = (searchParams.get("region") ?? "TR1").toUpperCase();
  const region: ServerRegion = VALID_REGIONS.has(rawRegion as ServerRegion)
    ? (rawRegion as ServerRegion)
    : "TR1";

  if (!rawRiotId.trim()) {
    return NextResponse.json(
      { error: "Lütfen bir Riot ID gir (Örn: DOBRO VECER#TR68)." },
      { status: 400 },
    );
  }

  try {
    const result = await fetchPlayerRecentMatches(rawRiotId, region, 5);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof RiotApiError) {
      return NextResponse.json(
        {
          error: error.message,
          statusCode: error.statusCode,
          riotStatus: error.riotCode ?? null,
        },
        { status: error.statusCode },
      );
    }

    return NextResponse.json(
      {
        error: "Riot API ile iletişim kurulurken beklenmeyen bir hata oluştu.",
      },
      { status: 500 },
    );
  }
}
