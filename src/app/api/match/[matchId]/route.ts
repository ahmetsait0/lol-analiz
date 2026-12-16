import { NextRequest, NextResponse } from "next/server";
import { fetchMatchDetailLive, RiotApiError } from "@/lib/riotApi";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ matchId: string }> },
) {
  const { matchId } = await params;
  const decodedId = decodeURIComponent(matchId).trim();
  const puuid = request.nextUrl.searchParams.get("puuid") ?? undefined;

  if (!decodedId) {
    return NextResponse.json(
      { error: "Geçerli bir maç kimliği belirtilmedi." },
      { status: 400 },
    );
  }

  try {
    const match = await fetchMatchDetailLive(decodedId, puuid);
    return NextResponse.json({ match }, { status: 200 });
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
      { error: "Maç detayları alınırken beklenmeyen bir hata oluştu." },
      { status: 500 },
    );
  }
}
