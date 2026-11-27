// [UI] KOMPONEN · DIALOG EKSPOR — dialog pilih format ekspor (PDF, DOCX, JSON)
"use client";

import { useEffect, useState } from "react";
import { useTeks } from "@/lib/teks";

export type FormatEkspor = "pdf" | "docx" | "json";

interface EksporDialogProps {
  open: boolean;
  formats: readonly FormatEkspor[];
  loading?: boolean;
  kunciAwal?: boolean;
  onExport: (format: FormatEkspor, denganKunci: boolean) => void;
  onCancel: () => void;
}

export default function EksporDialog({ open, formats, loading = false, kunciAwal = true, onExport, onCancel }: EksporDialogProps) {
  const t = useTeks().komponen;
  const [format, setFormat] = useState<FormatEkspor>(formats[0]);
  const [denganKunci, setDenganKunci] = useState(kunciAwal);

  useEffect(() => {
    if (!open) return;
    setFormat(formats[0]);
    setDenganKunci(kunciAwal);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onCancel();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const td = t.eksporDialog;
  const bisaKunci = format !== "json";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-[var(--scrim)]" onClick={() => !loading && onCancel()} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ekspor-title"
        className="relative z-10 w-full max-w-md mx-4 max-h-[90dvh] overflow-y-auto bg-[var(--canvas)] border border-[var(--line)] rounded-md p-6"
        style={{ boxShadow: "var(--shadow-overlay)" }}
      >
        <h2 id="ekspor-title" className="font-serif text-lg font-normal text-[var(--ink)] mb-1">
          {td.judul}
        </h2>
        <p className="text-sm text-[var(--ink-muted)] mb-4">{td.pilihFormat}</p>

        <div role="radiogroup" aria-label={td.pilihFormat} className="mb-4 divide-y divide-[var(--line)] border border-[var(--line)]">
          {formats.map((f) => {
            const aktif = f === format;
            return (
              <label
                key={f}
                className={`flex cursor-pointer items-start gap-3 px-3 py-2.5 transition-colors duration-[140ms] ${aktif ? "bg-[var(--accent-soft)]" : "hover:bg-[var(--surface)]"}`}
              >
                <input
                  type="radio"
                  name="format-ekspor"
                  checked={aktif}
                  disabled={loading}
                  onChange={() => setFormat(f)}
                  className="mt-1 accent-[var(--accent)]"
                />
                <span>
                  <span className="block font-mono text-sm text-[var(--ink)]">{td.format[f].nama}</span>
                  <span className="block text-xs text-[var(--ink-muted)]">{td.format[f].ket}</span>
                </span>
              </label>
            );
          })}
        </div>

        {bisaKunci && (
          <label className="mb-4 flex cursor-pointer select-none items-center gap-2 text-sm text-[var(--ink-muted)]">
            <input
              type="checkbox"
              checked={denganKunci}
              disabled={loading}
              onChange={(e) => setDenganKunci(e.target.checked)}
              className="accent-[var(--accent)]"
            />
            {td.sertakanKunci}
          </label>
        )}

        <div className="flex items-center justify-end gap-3 border-t border-[var(--line)] pt-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] border border-[var(--line)] rounded bg-[var(--canvas)] transition-colors duration-[140ms] ease-out focus-visible:outline-none disabled:opacity-50"
          >
            {t.konfirmasi.batal}
          </button>
          <button
            type="button"
            onClick={() => onExport(format, denganKunci)}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium rounded transition-colors duration-[140ms] ease-out focus-visible:outline-none disabled:opacity-50 bg-[var(--button-primary-bg)] text-[var(--button-primary-text)] hover:bg-[var(--button-primary-hover)] border border-[var(--button-primary-border)]"
          >
            {loading ? td.menyiapkan : td.ekspor}
          </button>
        </div>
      </div>
    </div>
  );
}
