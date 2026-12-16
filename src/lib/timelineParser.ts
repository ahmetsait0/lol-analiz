import type {
  LaneMatchup,
  LanePlayerSnapshot,
  LaneRole,
  MatchTimelineSummary,
  PlayerStats,
  TimelineMilestone,
  TimelinePoint,
} from "@/types/match";

export interface RiotTimelineParticipantFrameDto {
  participantId?: number;
  totalGold?: number;
  minionsKilled?: number;
  jungleMinionsKilled?: number;
  level?: number;
}

export interface RiotTimelineEventDto {
  type: string;
  timestamp?: number;
  killerId?: number;
  killerTeamId?: number;
  teamId?: number;
  monsterType?: string;
  buildingType?: string;
}

export interface RiotTimelineFrameDto {
  timestamp?: number;
  participantFrames?: Record<string, RiotTimelineParticipantFrameDto>;
  events?: RiotTimelineEventDto[];
}

export interface RiotTimelineDto {
  metadata?: {
    matchId?: string;
    participants?: string[];
  };
  info?: {
    frameInterval?: number;
    frames?: RiotTimelineFrameDto[];
  };
}

export interface TimelineParticipantMeta {
  participantId: number;
  teamId: 100 | 200;
  rawTeamPosition: string;
  playerName: string;
  championName: string;
  championIcon: string;
}

const LANE_ORDER: { role: LaneRole; roleLabel: string }[] = [
  { role: "TOP", roleLabel: "Üst" },
  { role: "JUNGLE", roleLabel: "Orman" },
  { role: "MIDDLE", roleLabel: "Orta" },
  { role: "BOTTOM", roleLabel: "Alt" },
  { role: "UTILITY", roleLabel: "Destek" },
];

export function parseRiotTimeline(params: {
  timelineDto: RiotTimelineDto;
  participantsMeta: TimelineParticipantMeta[];
  queueId: number;
  gameMode: string;
}): MatchTimelineSummary | null {
  const { timelineDto, participantsMeta, queueId, gameMode } = params;
  const frames = timelineDto.info?.frames;
  if (!Array.isArray(frames) || frames.length === 0) {
    return null;
  }

  const teamByPid = new Map<number, "blue" | "red">();
  for (const meta of participantsMeta) {
    teamByPid.set(meta.participantId, meta.teamId === 200 ? "red" : "blue");
  }

  const points: TimelinePoint[] = [];
  let firstBloodRecorded = false;

  for (let frameIndex = 0; frameIndex < frames.length; frameIndex++) {
    const frame = frames[frameIndex];
    const minute = frameIndex;
    const pFrames = frame.participantFrames ?? {};

    let blueGold = 0;
    let redGold = 0;

    for (const [key, pFrame] of Object.entries(pFrames)) {
      const pid = pFrame.participantId ?? Number(key);
      const team = teamByPid.get(pid);
      const gold = pFrame.totalGold ?? 0;
      if (team === "blue") {
        blueGold += gold;
      } else if (team === "red") {
        redGold += gold;
      }
    }

    const events: TimelineMilestone[] = [];
    const hordeRecorded = new Set<"blue" | "red">();

    for (const ev of frame.events ?? []) {
      if (ev.type === "CHAMPION_KILL" && !firstBloodRecorded) {
        const killerTeam = ev.killerId ? teamByPid.get(ev.killerId) : undefined;
        if (killerTeam) {
          firstBloodRecorded = true;
          events.push({
            minute,
            type: "FIRST_BLOOD",
            team: killerTeam,
            label: "İlk Kan",
          });
        }
      } else if (ev.type === "ELITE_MONSTER_KILL") {
        const team =
          ev.killerTeamId === 200
            ? "red"
            : ev.killerTeamId === 100
              ? "blue"
              : ev.killerId
                ? teamByPid.get(ev.killerId)
                : undefined;

        if (!team) continue;

        if (ev.monsterType === "BARON_NASHOR") {
          events.push({ minute, type: "BARON", team, label: "Baron" });
        } else if (ev.monsterType === "DRAGON") {
          events.push({ minute, type: "DRAGON", team, label: "Ejder" });
        } else if (ev.monsterType === "RIFTHERALD") {
          events.push({ minute, type: "HERALD", team, label: "Vadi Alameti" });
        } else if (ev.monsterType === "HORDE") {
          if (!hordeRecorded.has(team)) {
            hordeRecorded.add(team);
            events.push({
              minute,
              type: "HORDE",
              team,
              label: "Hiçlik Kurtçukları",
            });
          }
        }
      } else if (
        ev.type === "BUILDING_KILL" &&
        ev.buildingType === "TOWER_BUILDING"
      ) {
        // In Riot Match-V5 Timeline, ev.teamId is the team that owned the destroyed tower.
        const destroyingTeam =
          ev.teamId === 100
            ? "red"
            : ev.teamId === 200
              ? "blue"
              : ev.killerId
                ? teamByPid.get(ev.killerId)
                : undefined;

        if (destroyingTeam) {
          events.push({
            minute,
            type: "TOWER",
            team: destroyingTeam,
            label: "Kule",
          });
        }
      }
    }

    points.push({
      minute,
      blueGold,
      redGold,
      goldDiff: blueGold - redGold,
      events,
    });
  }

  let maxBlueLead = { minute: 0, gold: 0 };
  let maxRedLead = { minute: 0, gold: 0 };

  for (const pt of points) {
    if (pt.goldDiff > maxBlueLead.gold) {
      maxBlueLead = { minute: pt.minute, gold: pt.goldDiff };
    }
    if (pt.goldDiff < 0 && Math.abs(pt.goldDiff) > maxRedLead.gold) {
      maxRedLead = { minute: pt.minute, gold: Math.abs(pt.goldDiff) };
    }
  }

  let biggestSwing: MatchTimelineSummary["biggestSwing"] = null;
  if (points.length >= 4) {
    let bestAbs = 0;
    for (let i = 0; i <= points.length - 4; i++) {
      const startPt = points[i];
      const endPt = points[i + 3];
      const delta = endPt.goldDiff - startPt.goldDiff;
      const absDelta = Math.abs(delta);
      if (absDelta > bestAbs) {
        bestAbs = absDelta;
        biggestSwing = {
          fromMinute: startPt.minute,
          toMinute: endPt.minute,
          goldSwing: absDelta,
          favoredTeam: delta >= 0 ? "blue" : "red",
        };
      }
    }
  }

  const isClassicQueue =
    queueId !== 450 && queueId !== 1700 && gameMode === "CLASSIC";

  const frame10 = frames.length > 10 ? frames[10]?.participantFrames : undefined;
  const frame15 = frames.length > 15 ? frames[15]?.participantFrames : undefined;

  const findSnapshot = (
    meta: TimelineParticipantMeta,
  ): LanePlayerSnapshot => {
    const pidKey = String(meta.participantId);
    const p10 = frame10?.[pidKey];
    const p15 = frame15?.[pidKey];

    return {
      participantId: meta.participantId,
      playerName: meta.playerName,
      championName: meta.championName,
      championIcon: meta.championIcon,
      goldAt10: p10?.totalGold ?? null,
      csAt10:
        p10 != null
          ? (p10.minionsKilled ?? 0) + (p10.jungleMinionsKilled ?? 0)
          : null,
      levelAt10: p10?.level ?? null,
      goldAt15: p15?.totalGold ?? null,
      csAt15:
        p15 != null
          ? (p15.minionsKilled ?? 0) + (p15.jungleMinionsKilled ?? 0)
          : null,
      levelAt15: p15?.level ?? null,
    };
  };

  const laneMatchups: LaneMatchup[] = [];
  let allFiveLanesMatched = isClassicQueue;

  if (isClassicQueue) {
    for (const { role, roleLabel } of LANE_ORDER) {
      const blueMeta = participantsMeta.find(
        (m) => m.teamId === 100 && m.rawTeamPosition === role,
      );
      const redMeta = participantsMeta.find(
        (m) => m.teamId === 200 && m.rawTeamPosition === role,
      );

      if (!blueMeta || !redMeta) {
        allFiveLanesMatched = false;
        break;
      }

      const blueSnap = findSnapshot(blueMeta);
      const redSnap = findSnapshot(redMeta);

      laneMatchups.push({
        role,
        roleLabel,
        blue: blueSnap,
        red: redSnap,
        goldDiffAt10:
          blueSnap.goldAt10 !== null && redSnap.goldAt10 !== null
            ? blueSnap.goldAt10 - redSnap.goldAt10
            : null,
        csDiffAt10:
          blueSnap.csAt10 !== null && redSnap.csAt10 !== null
            ? blueSnap.csAt10 - redSnap.csAt10
            : null,
        goldDiffAt15:
          blueSnap.goldAt15 !== null && redSnap.goldAt15 !== null
            ? blueSnap.goldAt15 - redSnap.goldAt15
            : null,
        csDiffAt15:
          blueSnap.csAt15 !== null && redSnap.csAt15 !== null
            ? blueSnap.csAt15 - redSnap.csAt15
            : null,
      });
    }
  }

  return {
    points,
    laneMatchups: allFiveLanesMatched ? laneMatchups : [],
    hasStandardLanes: allFiveLanesMatched && laneMatchups.length === 5,
    maxBlueLead,
    maxRedLead,
    biggestSwing,
  };
}

export function buildParticipantMetaFromStats(
  players: PlayerStats[],
): TimelineParticipantMeta[] {
  return players.map((p, idx) => ({
    participantId: idx + 1,
    teamId: p.teamId,
    rawTeamPosition: p.teamPosition,
    playerName: p.riotIdTagline
      ? `${p.riotIdGameName}#${p.riotIdTagline}`
      : p.riotIdGameName,
    championName: p.championDisplayName,
    championIcon: p.championIconUrl ?? "",
  }));
}
