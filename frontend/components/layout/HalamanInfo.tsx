// [UI] KOMPONEN · KERANGKA HALAMAN INFO — tata letak halaman info (tentang, privasi, syarat, panduan)
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { isLoggedIn } from "@/lib/auth";
import { ArrowLeft } from "lucide-react";
import FooterSitus from "@/components/layout/FooterSitus";
import { useTeks } from "@/lib/teks";
import { useJudulTab } from "@/lib/teks/judulTab";

export function Bagian({ judul, children }: { judul: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="border-b border-[var(--line)] pb-2 font-serif text-lg font-normal text-[var(--ink)]">{judul}</h2>
      <div className="mt-3 space-y-3 font-sans text-sm leading-relaxed text-[var(--ink)]">{children}</div>
    </section>
  );
}

export default function HalamanInfo({
  judul,
  ringkasan,
  children,
}: {
  judul: string;
  ringkasan?: string;
  children: React.ReactNode;
}) {
  const t = useTeks();
  useJudulTab(judul.includes("BUTIR") ? judul : `${judul} - BUTIR`);
  // Dibaca setelah dimuat agar sama dengan hasil render server.
  const [masuk, setMasuk] = useState(false);
  useEffect(() => setMasuk(isLoggedIn()), []);
  const tujuan = masuk ? "/dashboard" : "/login";
  return (
    <div className="flex min-h-screen flex-col bg-[var(--canvas)] text-[var(--ink)]">
      <header className="bg-[var(--accent)] text-[var(--ink-on-accent)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-8 py-5 lg:px-12">
          <Link href={tujuan} className="font-serif text-xl font-medium tracking-tight focus-visible:outline-none">
            BUTIR
          </Link>
          <Link
            href={tujuan}
            className="font-sans text-xs text-[var(--ink-on-accent)]/85 underline-offset-4 hover:text-[var(--ink-on-accent)] hover:underline focus-visible:outline-none"
          >
            {masuk ? t.info.halaman.dashboard : t.info.halaman.masuk}
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
        <Link
          href={tujuan}
          className="inline-flex items-center gap-1.5 font-sans text-xs text-[var(--ink-muted)] transition-colors duration-[140ms] hover:text-[var(--accent-text)]"
        >
          <ArrowLeft size={14} strokeWidth={1.8} aria-hidden="true" />
          {masuk ? t.info.halaman.kembaliKeDashboard : t.info.halaman.kembaliKeMasuk}
        </Link>
        <h1 className="mt-4 font-serif text-3xl font-normal tracking-tight">{judul}</h1>
        {ringkasan && <p className="mt-2 max-w-2xl font-sans text-sm leading-relaxed text-[var(--ink-muted)]">{ringkasan}</p>}
        <div className="mt-8 space-y-8">{children}</div>
      </main>

      <FooterSitus />
    </div>
  );
}
