import type {
  LaneMatchup,
  LaneRole,
  MatchTimelineSummary,
  PlayerStats,
  TimelineMilestone,
  TimelinePoint,
} from "@/types/match";

const DDRAGON_VER = "16.24.1";

const ROLE_LABELS: Record<LaneRole, string> = {
  TOP: "Üst",
  JUNGLE: "Orman",
  MIDDLE: "Orta",
  BOTTOM: "Alt",
  UTILITY: "Destek",
};

const ROLE_ORDER: LaneRole[] = [
  "TOP",
  "JUNGLE",
  "MIDDLE",
  "BOTTOM",
  "UTILITY",
];

export interface LaneMinuteSnapshotPair {
  blueGold: number;
  blueCs: number;
  blueLevel: number;
  redGold: number;
  redCs: number;
  redLevel: number;
}

export function buildMockTimeline(params: {
  goldDiffCurve: number[];
  eventsByMinute: Record<number, Omit<TimelineMilestone, "minute">[]>;
  participants: PlayerStats[];
  snapshots10: Record<LaneRole, LaneMinuteSnapshotPair>;
  snapshots15: Record<LaneRole, LaneMinuteSnapshotPair>;
}): MatchTimelineSummary {
  const {
    goldDiffCurve,
    eventsByMinute,
    participants,
    snapshots10,
    snapshots15,
  } = params;

  const points: TimelinePoint[] = goldDiffCurve.map((diff, minute) => {
    const avgTeamGold = 2500 + minute * 1850;
    const blueGold = Math.round(avgTeamGold + diff / 2);
    const redGold = Math.round(avgTeamGold - diff / 2);
    const rawEvents = eventsByMinute[minute] ?? [];
    const events: TimelineMilestone[] = rawEvents.map((ev) => ({
      ...ev,
      minute,
    }));
    return {
      minute,
      blueGold,
      redGold,
      goldDiff: blueGold - redGold,
      events,
    };
  });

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

  const laneMatchups: LaneMatchup[] = ROLE_ORDER.map((role, idx) => {
    const blueP = participants.find(
      (p) => p.teamId === 100 && p.teamPosition === role,
    )!;
    const redP = participants.find(
      (p) => p.teamId === 200 && p.teamPosition === role,
    )!;

    const s10 = snapshots10[role];
    const s15 = snapshots15[role];

    return {
      role,
      roleLabel: ROLE_LABELS[role],
      blue: {
        participantId: idx + 1,
        playerName: `${blueP.riotIdGameName}#${blueP.riotIdTagline}`,
        championName: blueP.championDisplayName,
        championIcon: `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VER}/img/champion/${blueP.championName}.png`,
        goldAt10: s10.blueGold,
        csAt10: s10.blueCs,
        levelAt10: s10.blueLevel,
        goldAt15: s15.blueGold,
        csAt15: s15.blueCs,
        levelAt15: s15.blueLevel,
      },
      red: {
        participantId: idx + 6,
        playerName: `${redP.riotIdGameName}#${redP.riotIdTagline}`,
        championName: redP.championDisplayName,
        championIcon: `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VER}/img/champion/${redP.championName}.png`,
        goldAt10: s10.redGold,
        csAt10: s10.redCs,
        levelAt10: s10.redLevel,
        goldAt15: s15.redGold,
        csAt15: s15.redCs,
        levelAt15: s15.redLevel,
      },
      goldDiffAt10: s10.blueGold - s10.redGold,
      csDiffAt10: s10.blueCs - s10.redCs,
      goldDiffAt15: s15.blueGold - s15.redGold,
      csDiffAt15: s15.blueCs - s15.redCs,
    };
  });

  return {
    points,
    laneMatchups,
    hasStandardLanes: true,
    maxBlueLead,
    maxRedLead,
    biggestSwing,
  };
}

export function getMatch1Timeline(players: PlayerStats[]): MatchTimelineSummary {
  return buildMockTimeline({
    participants: players,
    goldDiffCurve: [
      0, 120, 290, 410, 820, 950, 1180, 900, 620, 250, -180, -490, -820, -1350,
      -1120, -640, 280, 1150, 1890, 2450, 3120, 3680, 4100, 5450, 8200, 9350,
      10120, 10850, 11200, 11540, 11780, 11920, 12000,
    ],
    eventsByMinute: {
      4: [{ type: "FIRST_BLOOD", team: "blue", label: "İlk Kan" }],
      6: [{ type: "HORDE", team: "blue", label: "Hiçlik Kurtçukları" }],
      8: [{ type: "DRAGON", team: "blue", label: "Ejder" }],
      12: [{ type: "TOWER", team: "red", label: "Kule" }],
      13: [{ type: "DRAGON", team: "red", label: "Ejder" }],
      15: [{ type: "HERALD", team: "blue", label: "Vadi Alameti" }],
      17: [
        { type: "TOWER", team: "blue", label: "Kule" },
        { type: "DRAGON", team: "blue", label: "Ejder" },
      ],
      22: [{ type: "DRAGON", team: "blue", label: "Ejder" }],
      24: [
        { type: "DRAGON", team: "blue", label: "Ejder" },
        { type: "BARON", team: "blue", label: "Baron" },
        { type: "TOWER", team: "blue", label: "Kule" },
      ],
      28: [{ type: "TOWER", team: "blue", label: "Kule" }],
      31: [{ type: "TOWER", team: "blue", label: "Kule" }],
    },
    snapshots10: {
      TOP: {
        blueGold: 3320,
        blueCs: 74,
        blueLevel: 8,
        redGold: 3680,
        redCs: 83,
        redLevel: 8,
      },
      JUNGLE: {
        blueGold: 3480,
        blueCs: 64,
        blueLevel: 7,
        redGold: 3310,
        redCs: 58,
        redLevel: 7,
      },
      MIDDLE: {
        blueGold: 4180,
        blueCs: 86,
        blueLevel: 9,
        redGold: 3420,
        redCs: 76,
        redLevel: 8,
      },
      BOTTOM: {
        blueGold: 3910,
        blueCs: 88,
        blueLevel: 7,
        redGold: 3560,
        redCs: 80,
        redLevel: 7,
      },
      UTILITY: {
        blueGold: 2490,
        blueCs: 14,
        blueLevel: 6,
        redGold: 2360,
        redCs: 12,
        redLevel: 6,
      },
    },
    snapshots15: {
      TOP: {
        blueGold: 5180,
        blueCs: 112,
        blueLevel: 10,
        redGold: 5640,
        redCs: 124,
        redLevel: 11,
      },
      JUNGLE: {
        blueGold: 5490,
        blueCs: 98,
        blueLevel: 10,
        redGold: 5120,
        redCs: 89,
        redLevel: 9,
      },
      MIDDLE: {
        blueGold: 6620,
        blueCs: 132,
        blueLevel: 12,
        redGold: 5340,
        redCs: 116,
        redLevel: 11,
      },
      BOTTOM: {
        blueGold: 6180,
        blueCs: 136,
        blueLevel: 10,
        redGold: 5490,
        redCs: 121,
        redLevel: 10,
      },
      UTILITY: {
        blueGold: 3840,
        blueCs: 20,
        blueLevel: 8,
        redGold: 3520,
        redCs: 17,
        redLevel: 8,
      },
    },
  });
}

export function getMatch2Timeline(players: PlayerStats[]): MatchTimelineSummary {
  return buildMockTimeline({
    participants: players,
    goldDiffCurve: [
      0, 160, 410, 750, 1280, 1650, 2100, 2450, 2720, 2940, 3150, 2860, 2320,
      1840, 1210, 460, -480, -1350, -2420, -3490, -4560, -7120, -8240, -9180,
      -10250, -11040, -11650, -12100, -12500,
    ],
    eventsByMinute: {
      3: [{ type: "FIRST_BLOOD", team: "blue", label: "İlk Kan" }],
      7: [{ type: "DRAGON", team: "blue", label: "Ejder" }],
      10: [{ type: "HORDE", team: "red", label: "Hiçlik Kurtçukları" }],
      12: [{ type: "DRAGON", team: "blue", label: "Ejder" }],
      15: [{ type: "HERALD", team: "blue", label: "Vadi Alameti" }],
      17: [
        { type: "DRAGON", team: "red", label: "Ejder" },
        { type: "TOWER", team: "red", label: "Kule" },
      ],
      21: [
        { type: "BARON", team: "red", label: "Baron" },
        { type: "TOWER", team: "red", label: "Kule" },
      ],
      23: [{ type: "DRAGON", team: "red", label: "Ejder" }],
      26: [{ type: "TOWER", team: "red", label: "Kule" }],
      28: [{ type: "DRAGON", team: "red", label: "Ejder" }],
    },
    snapshots10: {
      TOP: {
        blueGold: 3520,
        blueCs: 72,
        blueLevel: 8,
        redGold: 3390,
        redCs: 75,
        redLevel: 8,
      },
      JUNGLE: {
        blueGold: 4120,
        blueCs: 66,
        blueLevel: 8,
        redGold: 3420,
        redCs: 68,
        redLevel: 7,
      },
      MIDDLE: {
        blueGold: 3680,
        blueCs: 76,
        blueLevel: 8,
        redGold: 3490,
        redCs: 84,
        redLevel: 8,
      },
      BOTTOM: {
        blueGold: 3740,
        blueCs: 82,
        blueLevel: 7,
        redGold: 3310,
        redCs: 76,
        redLevel: 7,
      },
      UTILITY: {
        blueGold: 2510,
        blueCs: 11,
        blueLevel: 6,
        redGold: 2290,
        redCs: 12,
        redLevel: 6,
      },
    },
    snapshots15: {
      TOP: {
        blueGold: 5210,
        blueCs: 108,
        blueLevel: 10,
        redGold: 5490,
        redCs: 118,
        redLevel: 11,
      },
      JUNGLE: {
        blueGold: 5890,
        blueCs: 96,
        blueLevel: 10,
        redGold: 5620,
        redCs: 108,
        redLevel: 10,
      },
      MIDDLE: {
        blueGold: 5120,
        blueCs: 109,
        blueLevel: 10,
        redGold: 5690,
        redCs: 128,
        redLevel: 11,
      },
      BOTTOM: {
        blueGold: 5390,
        blueCs: 119,
        blueLevel: 9,
        redGold: 5180,
        redCs: 116,
        redLevel: 9,
      },
      UTILITY: {
        blueGold: 3580,
        blueCs: 15,
        blueLevel: 8,
        redGold: 3560,
        redCs: 18,
        redLevel: 8,
      },
    },
  });
}

export function getMatch3Timeline(players: PlayerStats[]): MatchTimelineSummary {
  return buildMockTimeline({
    participants: players,
    goldDiffCurve: [
      0, -90, -210, -340, -580, -420, -180, 140, 420, 680, 910, 740, 320, -450,
      -1180, -1620, -1240, -680, -150, 480, 1120, 1650, 2140, 2680, 3240, 3580,
      3890, 4210, 4520, 4890, 5210, 5620, 6450, 8820, 9450, 9120, 9400,
    ],
    eventsByMinute: {
      3: [{ type: "FIRST_BLOOD", team: "red", label: "İlk Kan" }],
      6: [{ type: "HORDE", team: "blue", label: "Hiçlik Kurtçukları" }],
      9: [{ type: "DRAGON", team: "blue", label: "Ejder" }],
      14: [{ type: "DRAGON", team: "red", label: "Ejder" }],
      16: [{ type: "HERALD", team: "blue", label: "Vadi Alameti" }],
      20: [{ type: "DRAGON", team: "blue", label: "Ejder" }],
      24: [{ type: "BARON", team: "blue", label: "Baron" }],
      26: [
        { type: "DRAGON", team: "blue", label: "Ejder" },
        { type: "TOWER", team: "blue", label: "Kule" },
      ],
      31: [{ type: "DRAGON", team: "red", label: "Ejder" }],
      33: [
        { type: "DRAGON", team: "blue", label: "Ejder" },
        { type: "TOWER", team: "blue", label: "Kule" },
      ],
      35: [{ type: "BARON", team: "blue", label: "Baron" }],
    },
    snapshots10: {
      TOP: {
        blueGold: 3640,
        blueCs: 78,
        blueLevel: 8,
        redGold: 3290,
        redCs: 68,
        redLevel: 8,
      },
      JUNGLE: {
        blueGold: 3380,
        blueCs: 58,
        blueLevel: 7,
        redGold: 3540,
        redCs: 65,
        redLevel: 7,
      },
      MIDDLE: {
        blueGold: 3820,
        blueCs: 88,
        blueLevel: 9,
        redGold: 3610,
        redCs: 82,
        redLevel: 8,
      },
      BOTTOM: {
        blueGold: 4120,
        blueCs: 89,
        blueLevel: 7,
        redGold: 3590,
        redCs: 78,
        redLevel: 7,
      },
      UTILITY: {
        blueGold: 2560,
        blueCs: 12,
        blueLevel: 6,
        redGold: 2340,
        redCs: 10,
        redLevel: 6,
      },
    },
    snapshots15: {
      TOP: {
        blueGold: 5610,
        blueCs: 118,
        blueLevel: 11,
        redGold: 5280,
        redCs: 102,
        redLevel: 10,
      },
      JUNGLE: {
        blueGold: 5190,
        blueCs: 88,
        blueLevel: 10,
        redGold: 5640,
        redCs: 98,
        redLevel: 10,
      },
      MIDDLE: {
        blueGold: 6120,
        blueCs: 135,
        blueLevel: 12,
        redGold: 5790,
        redCs: 124,
        redLevel: 11,
      },
      BOTTOM: {
        blueGold: 6580,
        blueCs: 138,
        blueLevel: 10,
        redGold: 5620,
        redCs: 120,
        redLevel: 10,
      },
      UTILITY: {
        blueGold: 3910,
        blueCs: 18,
        blueLevel: 8,
        redGold: 3680,
        redCs: 15,
        redLevel: 8,
      },
    },
  });
}

export function getMatch4Timeline(players: PlayerStats[]): MatchTimelineSummary {
  return buildMockTimeline({
    participants: players,
    goldDiffCurve: [
      0, -110, -290, -640, -980, -1240, -1620, -2050, -2480, -2890, -3420,
      -3980, -4510, -6120, -7640, -8420, -9150, -9840, -10420, -11240, -12180,
      -13450, -14220, -15120, -16050,
    ],
    eventsByMinute: {
      3: [{ type: "FIRST_BLOOD", team: "red", label: "İlk Kan" }],
      6: [{ type: "HORDE", team: "red", label: "Hiçlik Kurtçukları" }],
      8: [{ type: "DRAGON", team: "red", label: "Ejder" }],
      11: [{ type: "TOWER", team: "red", label: "Kule" }],
      14: [
        { type: "HERALD", team: "red", label: "Vadi Alameti" },
        { type: "TOWER", team: "red", label: "Kule" },
      ],
      16: [{ type: "DRAGON", team: "red", label: "Ejder" }],
      19: [{ type: "DRAGON", team: "blue", label: "Ejder" }],
      21: [
        { type: "BARON", team: "red", label: "Baron" },
        { type: "TOWER", team: "red", label: "Kule" },
      ],
      23: [{ type: "DRAGON", team: "red", label: "Ejder" }],
    },
    snapshots10: {
      TOP: {
        blueGold: 3110,
        blueCs: 71,
        blueLevel: 8,
        redGold: 4120,
        redCs: 86,
        redLevel: 9,
      },
      JUNGLE: {
        blueGold: 3180,
        blueCs: 58,
        blueLevel: 7,
        redGold: 3920,
        redCs: 72,
        redLevel: 8,
      },
      MIDDLE: {
        blueGold: 3580,
        blueCs: 76,
        blueLevel: 8,
        redGold: 3690,
        redCs: 81,
        redLevel: 8,
      },
      BOTTOM: {
        blueGold: 3420,
        blueCs: 75,
        blueLevel: 7,
        redGold: 3890,
        redCs: 84,
        redLevel: 7,
      },
      UTILITY: {
        blueGold: 2210,
        blueCs: 10,
        blueLevel: 6,
        redGold: 2680,
        redCs: 14,
        redLevel: 6,
      },
    },
    snapshots15: {
      TOP: {
        blueGold: 4680,
        blueCs: 106,
        blueLevel: 10,
        redGold: 6620,
        redCs: 131,
        redLevel: 12,
      },
      JUNGLE: {
        blueGold: 4820,
        blueCs: 88,
        blueLevel: 9,
        redGold: 6280,
        redCs: 112,
        redLevel: 11,
      },
      MIDDLE: {
        blueGold: 5390,
        blueCs: 114,
        blueLevel: 11,
        redGold: 5890,
        redCs: 121,
        redLevel: 11,
      },
      BOTTOM: {
        blueGold: 5180,
        blueCs: 112,
        blueLevel: 9,
        redGold: 6210,
        redCs: 126,
        redLevel: 10,
      },
      UTILITY: {
        blueGold: 3320,
        blueCs: 15,
        blueLevel: 7,
        redGold: 4210,
        redCs: 20,
        redLevel: 9,
      },
    },
  });
}

export function getMatch5Timeline(players: PlayerStats[]): MatchTimelineSummary {
  return buildMockTimeline({
    participants: players,
    goldDiffCurve: [
      0, 140, 320, 680, 950, 1280, 1740, 2150, 2680, 3120, 3540, 3980, 4420,
      4890, 5420, 6120, 6680, 7250, 7890, 9120, 9840, 10450, 11120, 11850,
      12420, 12950, 13410, 13650, 13820, 13700,
    ],
    eventsByMinute: {
      2: [{ type: "FIRST_BLOOD", team: "blue", label: "İlk Kan" }],
      6: [{ type: "DRAGON", team: "blue", label: "Ejder" }],
      7: [{ type: "HORDE", team: "blue", label: "Hiçlik Kurtçukları" }],
      12: [
        { type: "DRAGON", team: "blue", label: "Ejder" },
        { type: "TOWER", team: "blue", label: "Kule" },
      ],
      15: [{ type: "HERALD", team: "blue", label: "Vadi Alameti" }],
      19: [
        { type: "DRAGON", team: "blue", label: "Ejder" },
        { type: "TOWER", team: "blue", label: "Kule" },
      ],
      24: [{ type: "DRAGON", team: "blue", label: "Ejder" }],
      26: [
        { type: "BARON", team: "blue", label: "Baron" },
        { type: "TOWER", team: "blue", label: "Kule" },
      ],
    },
    snapshots10: {
      TOP: {
        blueGold: 3290,
        blueCs: 72,
        blueLevel: 8,
        redGold: 3480,
        redCs: 78,
        redLevel: 8,
      },
      JUNGLE: {
        blueGold: 3920,
        blueCs: 70,
        blueLevel: 8,
        redGold: 3180,
        redCs: 59,
        redLevel: 7,
      },
      MIDDLE: {
        blueGold: 3880,
        blueCs: 81,
        blueLevel: 9,
        redGold: 3320,
        redCs: 69,
        redLevel: 8,
      },
      BOTTOM: {
        blueGold: 4240,
        blueCs: 86,
        blueLevel: 7,
        redGold: 3390,
        redCs: 74,
        redLevel: 7,
      },
      UTILITY: {
        blueGold: 2810,
        blueCs: 15,
        blueLevel: 6,
        redGold: 2230,
        redCs: 9,
        redLevel: 6,
      },
    },
    snapshots15: {
      TOP: {
        blueGold: 5180,
        blueCs: 108,
        blueLevel: 10,
        redGold: 5490,
        redCs: 118,
        redLevel: 11,
      },
      JUNGLE: {
        blueGold: 6280,
        blueCs: 106,
        blueLevel: 11,
        redGold: 4920,
        redCs: 91,
        redLevel: 9,
      },
      MIDDLE: {
        blueGold: 6180,
        blueCs: 122,
        blueLevel: 12,
        redGold: 5120,
        redCs: 104,
        redLevel: 11,
      },
      BOTTOM: {
        blueGold: 6680,
        blueCs: 132,
        blueLevel: 10,
        redGold: 5140,
        redCs: 114,
        redLevel: 9,
      },
      UTILITY: {
        blueGold: 4480,
        blueCs: 24,
        blueLevel: 9,
        redGold: 3490,
        redCs: 14,
        redLevel: 8,
      },
    },
  });
}

export function getDemo28MinTimeline(
  players: PlayerStats[],
): MatchTimelineSummary {
  return buildMockTimeline({
    participants: players,
    // 28 minutes (0..28): early Blue lead (+1.45k at min 9), mid Red lead (-4.35k at min 19), massive 21->24 Blue swing (+6.85k), finishes +8.4k
    goldDiffCurve: [
      0, 180, 420, 690, 1080, 1290, 1410, 1320, 1450, 980, 420, -340, -1120,
      -1980, -2740, -3380, -3890, -4210, -4350, -3920, -3450, -3100, -420, 2180,
      3750, 5240, 6610, 7580, 8400,
    ],
    eventsByMinute: {
      4: [{ type: "FIRST_BLOOD", team: "blue", label: "İlk Kan" }],
      6: [{ type: "HORDE", team: "blue", label: "Hiçlik Kurtçukları" }],
      8: [{ type: "DRAGON", team: "blue", label: "Ejder" }],
      12: [
        { type: "TOWER", team: "red", label: "Kule" },
        { type: "DRAGON", team: "red", label: "Ejder" },
      ],
      15: [
        { type: "HERALD", team: "red", label: "Vadi Alameti" },
        { type: "TOWER", team: "red", label: "Kule" },
      ],
      18: [{ type: "DRAGON", team: "red", label: "Ejder" }],
      22: [
        { type: "DRAGON", team: "blue", label: "Ejder" },
        { type: "TOWER", team: "blue", label: "Kule" },
      ],
      23: [{ type: "BARON", team: "blue", label: "Baron" }],
      24: [{ type: "TOWER", team: "blue", label: "Kule" }],
      27: [
        { type: "DRAGON", team: "blue", label: "Ejder" },
        { type: "TOWER", team: "blue", label: "Kule" },
      ],
    },
    snapshots10: {
      TOP: {
        blueGold: 3490,
        blueCs: 78,
        blueLevel: 8,
        redGold: 3410,
        redCs: 76,
        redLevel: 8,
      },
      JUNGLE: {
        blueGold: 3560,
        blueCs: 68,
        blueLevel: 7,
        redGold: 3320,
        redCs: 62,
        redLevel: 7,
      },
      MIDDLE: {
        blueGold: 4120,
        blueCs: 88,
        blueLevel: 9,
        redGold: 3510,
        redCs: 77,
        redLevel: 8,
      },
      BOTTOM: {
        blueGold: 3680,
        blueCs: 84,
        blueLevel: 7,
        redGold: 3890,
        redCs: 86,
        redLevel: 7,
      },
      UTILITY: {
        blueGold: 2490,
        blueCs: 13,
        blueLevel: 6,
        redGold: 2390,
        redCs: 11,
        redLevel: 6,
      },
    },
    snapshots15: {
      TOP: {
        blueGold: 5120,
        blueCs: 114,
        blueLevel: 10,
        redGold: 5890,
        redCs: 126,
        redLevel: 11,
      },
      JUNGLE: {
        blueGold: 4980,
        blueCs: 96,
        blueLevel: 10,
        redGold: 5740,
        redCs: 104,
        redLevel: 10,
      },
      MIDDLE: {
        blueGold: 6210,
        blueCs: 134,
        blueLevel: 12,
        redGold: 5680,
        redCs: 120,
        redLevel: 11,
      },
      BOTTOM: {
        blueGold: 5340,
        blueCs: 122,
        blueLevel: 10,
        redGold: 6690,
        redCs: 138,
        redLevel: 11,
      },
      UTILITY: {
        blueGold: 3620,
        blueCs: 19,
        blueLevel: 8,
        redGold: 4050,
        redCs: 21,
        redLevel: 9,
      },
    },
  });
}
