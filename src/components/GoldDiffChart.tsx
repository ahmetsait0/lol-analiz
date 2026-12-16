"use client";

import { useId, useSyncExternalStore } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingUp, Zap, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { formatGoldShort, formatNumberTr } from "@/lib/formatters";
import type { MatchTimelineSummary, TimelinePoint } from "@/types/match";

const emptySubscribe = () => () => {};

function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

interface GoldDiffChartProps {
  timeline: MatchTimelineSummary | null;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: TimelinePoint }>;
}

function CustomGoldTooltip({ active, payload }: CustomTooltipProps) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;

  const isBlueAhead = point.goldDiff > 0;
  const isRedAhead = point.goldDiff < 0;
  const absDiff = Math.abs(point.goldDiff);

  return (
    <div className="min-w-[230px] max-w-[300px] rounded-xl border border-[#C89B3C]/45 bg-[#091428]/95 p-3.5 text-xs shadow-xl backdrop-blur-md">
      <div className="flex items-center justify-between gap-4 border-b border-[#1E2D44] pb-2">
        <span className="font-[family-name:var(--font-display)] text-sm font-extrabold text-[#F0E6D2]">
          {point.minute}. Dakika
        </span>
        <span
          className={`tabular-nums font-mono font-bold ${
            isBlueAhead
              ? "text-[#0AC8B9]"
              : isRedAhead
                ? "text-[#E84057]"
                : "text-[#8C9AB0]"
          }`}
        >
          {isBlueAhead
            ? `Mavi Takım +${formatNumberTr(absDiff)} Altın`
            : isRedAhead
              ? `Kırmızı Takım +${formatNumberTr(absDiff)} Altın`
              : "Eşit"}
        </span>
      </div>

      <div className="tabular-nums mt-2 flex items-center justify-between text-[11px] text-[#8C9AB0]">
        <span>
          Mavi:{" "}
          <strong className="font-mono text-[#0AC8B9]">
            {formatGoldShort(point.blueGold)}
          </strong>
        </span>
        <span>
          Kırmızı:{" "}
          <strong className="font-mono text-[#E84057]">
            {formatGoldShort(point.redGold)}
          </strong>
        </span>
      </div>

      {point.events.length > 0 && (
        <div className="mt-2.5 space-y-1 border-t border-[#1E2D44] pt-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#C89B3C]">
            Kritik Hedefler
          </div>
          {point.events.map((ev, idx) => (
            <div key={idx} className="flex items-center gap-1.5 text-[11px]">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  ev.team === "blue" ? "bg-[#0AC8B9]" : "bg-[#E84057]"
                }`}
              />
              <span
                className={
                  ev.team === "blue"
                    ? "font-semibold text-[#0AC8B9]"
                    : "font-semibold text-[#F599A6]"
                }
              >
                {ev.team === "blue" ? "Mavi Takım" : "Kırmızı Takım"}:
              </span>
              <span className="text-[#F0E6D2]">{ev.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function formatYAxisGold(value: number): string {
  if (value === 0) return "0";
  const sign = value > 0 ? "+" : "-";
  const absK = Math.abs(value) / 1000;
  const formatted = Number.isInteger(absK)
    ? String(absK)
    : absK.toFixed(1).replace(".", ",");
  return `${sign}${formatted}k`;
}

export function GoldDiffChart({ timeline }: GoldDiffChartProps) {
  const mounted = useIsClient();
  const uid = useId().replace(/:/g, "");
  const fillGradId = `gold-fill-${uid}`;
  const strokeGradId = `gold-stroke-${uid}`;

  if (!timeline || timeline.points.length === 0) {
    return (
      <section
        aria-label="Dakika Bazlı Altın Farkı Grafiği"
        className="hextech-card rounded-2xl p-5"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E2D44] bg-[#091428] text-[#C89B3C]">
            <TrendingUp className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-base font-bold text-[#F0E6D2]">
              Dakika Bazlı Altın Farkı Grafiği
            </h3>
            <p className="text-xs text-[#8C9AB0]">
              Bu maç için Riot Match-V5 zaman çizelgesi verisi bulunamadı.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const points = timeline.points;
  const dataMax = Math.max(...points.map((p) => p.goldDiff), 0);
  const dataMin = Math.min(...points.map((p) => p.goldDiff), 0);

  const rawOffset =
    dataMax <= 0 ? 0 : dataMin >= 0 ? 1 : dataMax / (dataMax - dataMin);
  const zeroOffset = Math.max(0, Math.min(1, rawOffset));

  const { maxBlueLead, maxRedLead, biggestSwing } = timeline;

  return (
    <section
      aria-labelledby="gold-diff-chart-heading"
      className="hextech-card rounded-2xl p-5 sm:p-6"
    >
      {/* Header + 3 Summary Badges */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#C89B3C]/45 bg-[#091428] text-[#C89B3C]">
            <TrendingUp className="h-4 w-4" />
          </span>
          <div>
            <h3
              id="gold-diff-chart-heading"
              className="font-[family-name:var(--font-display)] text-base font-extrabold text-[#F0E6D2] sm:text-lg"
            >
              Dakika Bazlı Altın Farkı Grafiği
            </h3>
            <p className="text-xs text-[#8C9AB0]">
              0 çizgisinin üstü Mavi Takım, altı Kırmızı Takım altın üstünlüğünü
              gösterir.
            </p>
          </div>
        </div>

        {/* 3 Top Summary Badges */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Mavi Zirve */}
          <div className="tabular-nums inline-flex items-center gap-1.5 rounded-lg border border-[#0AC8B9]/35 bg-[#0AC8B9]/10 px-3 py-1.5">
            <ArrowUpRight className="h-3.5 w-3.5 text-[#0AC8B9]" />
            <span className="font-semibold text-[#8C9AB0]">Mavi Zirve:</span>
            <strong className="font-mono text-[#0AC8B9]">
              {maxBlueLead.gold > 0
                ? `+${formatGoldShort(maxBlueLead.gold)} (${maxBlueLead.minute}. dk)`
                : "Öne Geçemedi"}
            </strong>
          </div>

          {/* Kırmızı Zirve */}
          <div className="tabular-nums inline-flex items-center gap-1.5 rounded-lg border border-[#E84057]/35 bg-[#E84057]/10 px-3 py-1.5">
            <ArrowDownRight className="h-3.5 w-3.5 text-[#E84057]" />
            <span className="font-semibold text-[#8C9AB0]">Kırmızı Zirve:</span>
            <strong className="font-mono text-[#F599A6]">
              {maxRedLead.gold > 0
                ? `+${formatGoldShort(maxRedLead.gold)} (${maxRedLead.minute}. dk)`
                : "Öne Geçemedi"}
            </strong>
          </div>

          {/* Kırılma Anı */}
          {biggestSwing && (
            <div className="tabular-nums inline-flex items-center gap-1.5 rounded-lg border border-[#C89B3C]/45 bg-[#C89B3C]/12 px-3 py-1.5">
              <Zap className="h-3.5 w-3.5 text-[#DFB75A]" />
              <span className="font-semibold text-[#DFB75A]">Kırılma Anı:</span>
              <strong className="font-mono text-[#F0E6D2]">
                {biggestSwing.fromMinute}–{biggestSwing.toMinute}. dk arası{" "}
                {biggestSwing.favoredTeam === "blue" ? "Mavi" : "Kırmızı"} +
                {formatGoldShort(biggestSwing.goldSwing)}
              </strong>
            </div>
          )}
        </div>
      </div>

      {/* Chart Area */}
      <div className="mt-5 h-[280px] w-full rounded-xl border border-[#1E2D44]/80 bg-[#091428]/75 p-2 sm:h-[310px] sm:p-4">
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={points}
              margin={{ top: 12, right: 14, left: -6, bottom: 4 }}
            >
              <defs>
                <linearGradient id={fillGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset={0} stopColor="#0AC8B9" stopOpacity={0.38} />
                  <stop
                    offset={zeroOffset}
                    stopColor="#0AC8B9"
                    stopOpacity={0.07}
                  />
                  <stop
                    offset={zeroOffset}
                    stopColor="#E84057"
                    stopOpacity={0.07}
                  />
                  <stop offset={1} stopColor="#E84057" stopOpacity={0.38} />
                </linearGradient>

                <linearGradient id={strokeGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset={0} stopColor="#0AC8B9" />
                  <stop offset={zeroOffset} stopColor="#0AC8B9" />
                  <stop offset={zeroOffset} stopColor="#E84057" />
                  <stop offset={1} stopColor="#E84057" />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke="#1E2D44"
                strokeDasharray="3 3"
                vertical={false}
                opacity={0.7}
              />

              <XAxis
                dataKey="minute"
                tickFormatter={(val: number) => `${val} dk`}
                stroke="#607089"
                tick={{ fill: "#8C9AB0", fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: "#1E2D44" }}
                minTickGap={24}
              />

              <YAxis
                tickFormatter={formatYAxisGold}
                stroke="#607089"
                tick={{ fill: "#8C9AB0", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={48}
              />

              <ReferenceLine
                y={0}
                stroke="#C89B3C"
                strokeOpacity={0.65}
                strokeDasharray="4 4"
              />

              <Tooltip
                content={<CustomGoldTooltip />}
                cursor={{
                  stroke: "#C89B3C",
                  strokeWidth: 1,
                  strokeDasharray: "3 3",
                }}
              />

              <Area
                type="monotone"
                dataKey="goldDiff"
                stroke={`url(#${strokeGradId})`}
                strokeWidth={2.5}
                fill={`url(#${fillGradId})`}
                activeDot={{
                  r: 5,
                  fill: "#DFB75A",
                  stroke: "#091428",
                  strokeWidth: 2,
                }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full w-full animate-pulse rounded-lg bg-[#0F1D33]/40" />
        )}
      </div>
    </section>
  );
}
