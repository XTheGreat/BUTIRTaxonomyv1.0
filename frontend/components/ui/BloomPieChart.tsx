// [UI] KOMPONEN · GRAFIK PIE BLOOM — diagram distribusi Bloom
"use client";

import React from "react";
import { useTeks } from "@/lib/teks";

export type BloomLevel = "C1" | "C2" | "C3" | "C4" | "C5" | "C6";

export const BLOOM_LEVELS: BloomLevel[] = ["C1", "C2", "C3", "C4", "C5", "C6"];

export const BLOOM_LABELS: Record<BloomLevel, string> = {
  C1: "Mengingat",
  C2: "Memahami",
  C3: "Menerapkan",
  C4: "Menganalisis",
  C5: "Mengevaluasi",
  C6: "Mencipta",
};

export interface BloomPieChartProps {
  bloom: Record<string, number>;
  total: number;
}

export const BLOOM_COLORS: Record<BloomLevel, string> = {
  C1: "var(--bloom-c1)",
  C2: "var(--bloom-c2)",
  C3: "var(--bloom-c3)",
  C4: "var(--bloom-c4)",
  C5: "var(--bloom-c5)",
  C6: "var(--bloom-c6)",
};

export default function BloomPieChart({ bloom, total }: BloomPieChartProps) {
  const t = useTeks().komponen.bloom;
  const cx = 90;
  const cy = 90;
  const radius = 62;
  const ketebalanCincin = 32;
  const keliling = 2 * Math.PI * radius;
  let jedaAnimasi = 0;

  function getCoordinates(percent: number) {
    const angle = percent * 2 * Math.PI - Math.PI / 2;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  }

  const effectiveTotal = total > 0 ? total : 100;
  let accumulated = 0;

  const slices = BLOOM_LEVELS.map((level) => {
    const value = bloom[level] || 0;
    const startPct = accumulated;
    accumulated += value;
    const endPct = accumulated;
    return {
      level,
      value,
      startPct: startPct / effectiveTotal,
      endPct: endPct / effectiveTotal,
      color: BLOOM_COLORS[level],
    };
  });

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6 py-3 my-2">
      
      <div className="relative shrink-0">
        <svg
          width="180"
          height="180"
          viewBox="0 0 180 180"
          className="select-none"
        >
          {total === 0 ? (
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="transparent"
              stroke="var(--line)"
              strokeWidth={ketebalanCincin}
            />
          ) : (
            slices.map((slice) => {
              if (slice.value === 0) return null;
              const sliceSpan = slice.endPct - slice.startPct;
              const panjangBusur = keliling * sliceSpan;
              const durasiAnimasi = Math.max(150, Math.round(sliceSpan * 900));
              const delayAnimasi = jedaAnimasi;
              jedaAnimasi += durasiAnimasi;
              const style = {
                "--pie-slice-length": `${panjangBusur}px`,
                animationDelay: `${delayAnimasi}ms`,
                animationDuration: `${durasiAnimasi}ms`,
              } as React.CSSProperties;

              if (slice.value === effectiveTotal) {
                return (
                  <circle
                    key={slice.level}
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={ketebalanCincin}
                    strokeDasharray={`${panjangBusur} ${keliling}`}
                    className="diagram-animasi diagram-pie-slice transition-opacity duration-140 hover:opacity-90"
                    style={style}
                  />
                );
              }

              const [startX, startY] = getCoordinates(slice.startPct);
              const [endX, endY] = getCoordinates(slice.endPct);
              const largeArcFlag = sliceSpan > 0.5 ? 1 : 0;

              const pathData = `M ${startX} ${startY} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${endX} ${endY}`;

              return (
                <path
                  key={slice.level}
                  d={pathData}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={ketebalanCincin}
                  strokeDasharray={`${panjangBusur} ${keliling}`}
                  strokeLinecap="butt"
                  className="diagram-animasi diagram-pie-slice transition-opacity duration-140 hover:opacity-90"
                  style={style}
                >
                  <title>{`${slice.level} (${t.tingkat[slice.level]}): ${slice.value}%`}</title>
                </path>
              );
            })
          )}

          {total > 0 && slices.filter((slice) => slice.value > 0).length > 1 && (
            <g aria-hidden="true" pointerEvents="none" stroke="var(--canvas)" strokeWidth="2">
              {slices.filter((slice) => slice.value > 0).map((slice) => {
                const angle = slice.startPct * 2 * Math.PI - Math.PI / 2;
                const innerRadius = radius - ketebalanCincin / 2;
                const outerRadius = radius + ketebalanCincin / 2;
                return (
                  <line
                    key={`pemisah-${slice.level}`}
                    x1={cx + innerRadius * Math.cos(angle)}
                    y1={cy + innerRadius * Math.sin(angle)}
                    x2={cx + outerRadius * Math.cos(angle)}
                    y2={cy + outerRadius * Math.sin(angle)}
                  />
                );
              })}
            </g>
          )}

          <circle cx={cx} cy={cy} r="46" fill="var(--surface)" />
          <text
            x={cx}
            y={cy - 7}
            textAnchor="middle"
            className="text-[10px] font-sans fill-[var(--ink-muted)] font-medium"
          >
            {t.total}
          </text>
          <text
            x={cx}
            y={cy + 13}
            textAnchor="middle"
            className={`text-base font-sans font-bold tabular-nums ${
              total === 100 ? "fill-[var(--status-diterima)]" : "fill-[var(--status-ditolak)]"
            }`}
          >
            {total}%
          </text>
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-2 w-full text-xs">
        {BLOOM_LEVELS.map((level) => {
          const val = bloom[level] || 0;
          return (
            <div
              key={level}
              className="flex items-center justify-between gap-2 p-1.5 rounded hover:bg-[var(--line)]/20 transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-4 h-2 rounded-sm shrink-0"
                  style={{ backgroundColor: BLOOM_COLORS[level] }}
                />
                <span className="font-mono text-[11px] font-semibold text-[var(--accent-text)]">
                  {level}
                </span>
                <span className="text-[11px] text-[var(--ink-muted)] font-sans truncate">
                  {t.tingkat[level]}
                </span>
              </div>
              <span className="font-sans font-semibold text-[var(--ink)] tabular-nums shrink-0">
                {val}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
