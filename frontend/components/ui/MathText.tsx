// [UI] KOMPONEN · TEKS MATEMATIKA — render teks dengan rumus (KaTeX)
"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import katex from "katex";
import "katex/contrib/mhchem";
import "katex/dist/katex.min.css";

export interface MathTextProps {
  text: string;
  className?: string;
  gulir?: boolean;
}

type Segment =
  | { kind: "teks"; value: string }
  | { kind: "rumus"; value: string; display: boolean };

const POLA_RUMUS =
  /\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]|\$\$([\s\S]+?)\$\$|\$(?!\s)((?:[^$\\]|\\.)+?)(?<!\s)\$(?!\d)/g;

// Sebagian butir AI menulis perintah LaTeX tanpa $...$, mis. \vec{v_1} atau \sqrt{10}.
const ARG = String.raw`\{(?:[^{}]|\{[^{}]*\})*\}`;
const POLA_TELANJANG = new RegExp(
  String.raw`\\(?:(?:d?frac)${ARG}${ARG}|(?:sqrt)(?:\[[^\]]*\])?${ARG}|(?:vec|hat|bar|overline)${ARG}|(?:times|cdot|div|pm|leq?|geq?|neq|approx|infty|pi|theta|alpha|beta|lambda|mu|Delta|circ)(?![A-Za-z]))`,
  "g"
);

function pecahTelanjang(teks: string): Segment[] {
  const hasil: Segment[] = [];
  let terakhir = 0;
  for (const m of teks.matchAll(POLA_TELANJANG)) {
    const awal = m.index ?? 0;
    if (awal > terakhir) hasil.push({ kind: "teks", value: teks.slice(terakhir, awal) });
    hasil.push({ kind: "rumus", value: m[0], display: false });
    terakhir = awal + m[0].length;
  }
  if (terakhir < teks.length) hasil.push({ kind: "teks", value: teks.slice(terakhir) });
  return hasil;
}

function pecah(text: string): Segment[] {
  const hasil: Segment[] = [];
  let terakhir = 0;
  for (const m of text.matchAll(POLA_RUMUS)) {
    const awal = m.index ?? 0;
    if (awal > terakhir) {
      hasil.push(...pecahTelanjang(text.slice(terakhir, awal)));
    }
    const display = m[2] !== undefined || m[3] !== undefined;
    const isi = (m[1] ?? m[2] ?? m[3] ?? m[4] ?? "").trim();
    hasil.push({ kind: "rumus", value: isi, display });
    terakhir = awal + m[0].length;
  }
  if (terakhir < text.length) {
    hasil.push(...pecahTelanjang(text.slice(terakhir)));
  }
  return hasil;
}

function renderRumus(isi: string, display: boolean): string | null {
  try {
    return katex.renderToString(isi, {
      displayMode: display,
      throwOnError: true,
      strict: "ignore",
    });
  } catch {
    return null;
  }
}

function Rumus({
  html,
  display,
  bolehGulir,
}: {
  html: string;
  display: boolean;
  bolehGulir: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [gulir, setGulir] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ukur = () => {
      const isi = el.querySelector(".katex");
      setGulir(!!isi && isi.getBoundingClientRect().width > el.clientWidth + 1);
    };
    ukur();
    const pengamat = new ResizeObserver(ukur);
    pengamat.observe(el);
    return () => pengamat.disconnect();
  }, [html]);

  return (
    <span
      ref={ref}
      className={`relative max-w-full align-middle ${
        display ? "block my-2" : "inline-block"
      } ${
        gulir
          ? bolehGulir
            ? "overflow-x-auto overflow-y-hidden py-0.5 [scrollbar-width:thin]"
            : "overflow-hidden"
          : ""
      }`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export default function MathText({ text, className = "", gulir = true }: MathTextProps) {
  const segmen = useMemo(() => pecah(text || ""), [text]);

  return (
    <span className={`[&_.katex]:text-[1.05em] ${className}`}>
      {segmen.map((seg, i) => {
        if (seg.kind === "teks") return <span key={i}>{seg.value}</span>;

        const html = renderRumus(seg.value, seg.display);
        if (html === null) {
          return (
            <span key={i} className="font-mono text-[0.9em]">
              {seg.value}
            </span>
          );
        }
        return <Rumus key={i} html={html} display={seg.display} bolehGulir={gulir} />;
      })}
    </span>
  );
}
