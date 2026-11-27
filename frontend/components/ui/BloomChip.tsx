// [UI] KOMPONEN · CHIP BLOOM — label kecil level Bloom (C1-C6)
"use client";

import React from "react";
import { useTeks } from "@/lib/teks";

export interface BloomChipProps {
  level: string;
  target?: string | null;
  className?: string;
}

export default function BloomChip({ level, target, className = "" }: BloomChipProps) {
  const t = useTeks().komponen.bloom;
  if (!level) return null;
  const bergeser = !!target && target !== level;
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <span
        className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-['Times_New_Roman',Times,serif] font-semibold bg-[var(--surface)] text-[var(--accent-text)] border border-[var(--line)]"
      >
        {level}
      </span>
      {bergeser && (
        <span
          className="font-mono text-[10px] font-semibold text-[var(--accent-text)] whitespace-nowrap"
          title={t.bergeser(target!, level)}
        >
          {t.target(target!)}
        </span>
      )}
    </span>
  );
}
