export type ServerRegion = "TR1" | "EUW1" | "EUN1" | "NA1" | "KR";

export type LaneRole = "TOP" | "JUNGLE" | "MIDDLE" | "BOTTOM" | "UTILITY";

export type AIAnalysisMode = "coach" | "roast";

export interface ItemSlot {
  itemId: number;
  name: string;
  shortCode: string;
  iconUrl?: string;
}

export interface PlayerStats {
  puuid: string;
  riotIdGameName: string;
  riotIdTagline: string;
  summonerLevel: number;
  rankLabel: string;
  teamId: 100 | 200;
  teamPosition: LaneRole;
  championId: number;
  championName: string;
  championDisplayName: string;
  championIconUrl?: string;
  champLevel: number;
  kills: number;
  deaths: number;
  assists: number;
  totalMinionsKilled: number;
  neutralMinionsKilled: number;
  csPerMinute: number;
  totalDamageDealtToChampions: number;
  damageShare: number;
  visionScore: number;
  wardsPlaced: number;
  wardsKilled: number;
  goldEarned: number;
  items: (ItemSlot | null)[];
  trinket: ItemSlot | null;
  win: boolean;
  isTargetPlayer?: boolean;
  mvpBadge?: "MVP" | "ACE" | null;
}

export interface TeamObjectives {
  teamId: 100 | 200;
  win: boolean;
  totalKills: number;
  totalGold: number;
  baronKills: number;
  dragonKills: number;
  towerKills: number;
  riftHeraldKills: number;
  voidGrubKills: number;
}

export interface ZeitnotPlayerHighlight {
  playerName: string;
  championName: string;
  tag: string;
  reason: string;
}

export interface ZeitnotTeamEvaluation {
  mvp: ZeitnotPlayerHighlight;
  worst: ZeitnotPlayerHighlight;
}

export interface ZeitnotAnalysis {
  mode: "coach" | "roast";
  headline: string;
  summary: string;
  turningPoint: string;
  blueTeam: ZeitnotTeamEvaluation;
  redTeam: ZeitnotTeamEvaluation;
  closingNote: string;
}

export interface MatchSummary {
  matchId: string;
  region: ServerRegion;
  queueName: string;
  gameDurationSeconds: number;
  playedAgo: string;
  win: boolean;
  playerName: string;
  championName: string;
  championDisplayName: string;
  championIconUrl?: string;
  teamPosition: LaneRole;
  kills: number;
  deaths: number;
  assists: number;
  totalCs: number;
  csPerMinute: number;
  damageShare: number;
  totalDamage: number;
  mvpBadge?: "MVP" | "ACE" | null;
}

export interface TimelineMilestone {
  minute: number;
  type: "BARON" | "DRAGON" | "HERALD" | "HORDE" | "TOWER" | "FIRST_BLOOD";
  team: "blue" | "red";
  label: string;
}

export interface TimelinePoint {
  minute: number;
  blueGold: number;
  redGold: number;
  goldDiff: number;
  events: TimelineMilestone[];
}

export interface LanePlayerSnapshot {
  participantId: number;
  playerName: string;
  championName: string;
  championIcon: string;
  goldAt10: number | null;
  csAt10: number | null;
  levelAt10: number | null;
  goldAt15: number | null;
  csAt15: number | null;
  levelAt15: number | null;
}

export interface LaneMatchup {
  role: "TOP" | "JUNGLE" | "MIDDLE" | "BOTTOM" | "UTILITY";
  roleLabel: string;
  blue: LanePlayerSnapshot;
  red: LanePlayerSnapshot;
  goldDiffAt10: number | null;
  csDiffAt10: number | null;
  goldDiffAt15: number | null;
  csDiffAt15: number | null;
}

export interface MatchTimelineSummary {
  points: TimelinePoint[];
  laneMatchups: LaneMatchup[];
  hasStandardLanes: boolean;
  maxBlueLead: { minute: number; gold: number };
  maxRedLead: { minute: number; gold: number };
  biggestSwing: {
    fromMinute: number;
    toMinute: number;
    goldSwing: number;
    favoredTeam: "blue" | "red";
  } | null;
}

export interface MatchDetail {
  dataSource?: "live" | "mock";
  metadata: {
    matchId: string;
    region: ServerRegion;
    dataVersion: string;
    participants: string[];
  };
  info: {
    gameCreation: number;
    gameDuration: number;
    gameMode: string;
    queueId: number;
    queueName: string;
    gameVersion: string;
    playedAgo: string;
    teams: [TeamObjectives, TeamObjectives];
    participants: PlayerStats[];
  };
  aiAnalysis?: Record<AIAnalysisMode, ZeitnotAnalysis>;
  timeline: MatchTimelineSummary | null;
}
