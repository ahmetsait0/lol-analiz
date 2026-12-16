"use client";

import { useState } from "react";
import type { LaneRole } from "@/types/match";

interface ChampionAvatarProps {
  championName: string;
  championDisplayName: string;
  iconUrl?: string;
  role?: LaneRole;
  level?: number;
  size?: "sm" | "md" | "lg";
  highlight?: boolean;
}

const ROLE_ACCENTS: Record<
  LaneRole,
  { bg: string; ring: string; text: string }
> = {
  TOP: {
    bg: "from-[#1A2D4A] to-[#0E1B30]",
    ring: "border-[#C89B3C]/50",
    text: "text-[#F0E6D2]",
  },
  JUNGLE: {
    bg: "from-[#112F3B] to-[#0C1D2D]",
    ring: "border-[#0AC8B9]/45",
    text: "text-[#A7F3EC]",
  },
  MIDDLE: {
    bg: "from-[#222B4A] to-[#101A33]",
    ring: "border-[#C89B3C]/60",
    text: "text-[#DFB75A]",
  },
  BOTTOM: {
    bg: "from-[#2D1F30] to-[#121A30]",
    ring: "border-[#E84057]/45",
    text: "text-[#F6B8C1]",
  },
  UTILITY: {
    bg: "from-[#132C3F] to-[#0D1B2E]",
    ring: "border-[#63B3ED]/45",
    text: "text-[#BEE3F8]",
  },
};

export function ChampionAvatar({
  championDisplayName,
  iconUrl,
  role = "MIDDLE",
  level,
  size = "md",
  highlight = false,
}: ChampionAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const palette = ROLE_ACCENTS[role];
  const initials = championDisplayName
    .replace(/[^a-zA-ZÇĞİÖŞÜçğıöşü]/g, "")
    .slice(0, 2)
    .toUpperCase();

  const sizeClasses = {
    sm: "h-9 w-9 text-xs rounded-lg",
    md: "h-12 w-12 text-sm rounded-xl",
    lg: "h-14 w-14 text-base rounded-xl",
  }[size];

  const showImage = Boolean(iconUrl && !imgFailed);

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`flex items-center justify-center overflow-hidden border bg-gradient-to-br font-[family-name:var(--font-display)] font-bold tracking-wider shadow-inner ${sizeClasses} ${palette.bg} ${
          highlight ? "border-[#C89B3C] ring-1 ring-[#C89B3C]/40" : palette.ring
        } ${palette.text}`}
        aria-label={championDisplayName}
        title={championDisplayName}
      >
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={iconUrl}
            alt={championDisplayName}
            className="h-full w-full object-cover"
            onError={() => setImgFailed(true)}
          />
        ) : (
          initials
        )}
      </div>
      {typeof level === "number" && (
        <span className="tabular-nums absolute -bottom-1 -right-1 flex h-4 min-w-[18px] items-center justify-center rounded border border-[#C89B3C]/60 bg-[#091428] px-1 font-mono text-[10px] font-bold leading-none text-[#F0E6D2]">
          {level}
        </span>
      )}
    </div>
  );
}
