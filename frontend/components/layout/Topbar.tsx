// [UI] KOMPONEN · TOPBAR — bilah atas: breadcrumb dan indikator generasi butir
// ↳ terdapat backend di file backend/app/routers/generasi.py → GET /api/kisi-kisi/{kisi_kisi_id}/status · cari komentar: INI ADALAH BACKEND DARI INDIKATOR GENERASI TOPBAR
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import { useTeks } from "@/lib/teks";
import { PanelLeftOpen } from "lucide-react";
import { useEffect, useState } from "react";

interface TopbarProps {
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
  onOpenMobileMenu?: () => void;
}

export default function Topbar({
  onToggleSidebar,
  isSidebarOpen = true,
  onOpenMobileMenu,
}: TopbarProps) {
  const pathname = usePathname();
  const t = useTeks();
  const [activeGenId, setActiveGenId] = useState<string | null>(null);

  useEffect(() => {
    const updateActiveGen = () => {
      try {
        const raw = localStorage.getItem("butir_active_generation");
        if (raw) {
          const parsed = JSON.parse(raw);
          setActiveGenId(parsed.id || null);
        } else {
          setActiveGenId(null);
        }
      } catch {
        setActiveGenId(null);
      }
    };

    updateActiveGen();
    window.addEventListener("generation_status_changed", updateActiveGen);
    window.addEventListener("storage", updateActiveGen);
    return () => {
      window.removeEventListener("generation_status_changed", updateActiveGen);
      window.removeEventListener("storage", updateActiveGen);
    };
  }, []);

  useEffect(() => {
    if (!activeGenId) return;
    let dibatalkan = false;
    const cekMasihBerjalan = async () => {
      try {
        const data = await apiFetch(`/api/kisi-kisi/${activeGenId}/status`);
        if (dibatalkan || !data || !data.total) return;
        const berjalan = data.items.some(
          (item: { status: string }) =>
            item.status === "draft" || item.status === "debating"
        );
        if (!berjalan) {
          localStorage.removeItem("butir_active_generation");
          setActiveGenId(null);
          window.dispatchEvent(new Event("generation_status_changed"));
        }
      } catch (err) {
        // 404/403: kisi-kisi sudah tidak ada (dihapus, atau database direset) atau bukan milik akun ini.
        // Tanpa ini penanda lama di localStorage membuat browser menembak endpoint yang sama tiap 5 detik.
        if (!dibatalkan && err instanceof ApiError && (err.status === 404 || err.status === 403)) {
          try {
            localStorage.removeItem("butir_active_generation");
          } catch {}
          setActiveGenId(null);
          window.dispatchEvent(new Event("generation_status_changed"));
        }
      }
    };
    cekMasihBerjalan();
    const interval = setInterval(cekMasihBerjalan, 5000);
    return () => {
      dibatalkan = true;
      clearInterval(interval);
    };
  }, [activeGenId]);

  const handleToggle = onToggleSidebar || onOpenMobileMenu;

  const segments = pathname.split("/").filter(Boolean);
  const breadcrumbItems = segments.map((seg, idx) => {
    const isId = seg.length > 20 || !isNaN(Number(seg));
    const label = isId
      ? `#${seg.slice(0, 6)}...`
      : seg === "pengaturan"
        ? t.akun.pengaturan.judul
        : t.shell.topbar.rute[seg] || seg;
    const href = "/" + segments.slice(0, idx + 1).join("/");
    const isLast = idx === segments.length - 1;
    return { label, href, isLast };
  });

  return (
    <header className="h-12 bg-[var(--canvas)] flex items-center justify-between px-4 sm:px-6 shrink-0 select-none sticky top-0 z-20">
      <div className="flex items-center gap-3 min-w-0">
        {handleToggle && !isSidebarOpen && (
          <button
            onClick={handleToggle}
            className="p-1.5 -ml-1 text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--line)]/40 rounded transition-colors focus-visible:outline-none"
            aria-label={t.shell.topbar.bukaBilahSamping}
            title={t.shell.topbar.bukaBilahSamping}
          >
            <PanelLeftOpen size={18} strokeWidth={1.5} />
          </button>
        )}

        <nav
          aria-label={t.shell.topbar.breadcrumb}
          className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)] truncate"
        >
          <span className="text-[var(--ink-muted)] hidden sm:inline">{t.shell.topbar.pengajar}</span>
          {breadcrumbItems.map((item, idx) => (
            <span key={idx} className="flex items-center gap-1.5 truncate">
              <span className="text-[var(--line-strong)]">/</span>
              <span
                className={`truncate ${
                  item.isLast
                    ? "text-[var(--ink)] font-medium"
                    : "text-[var(--ink-muted)]"
                }`}
              >
                {item.label}
              </span>
            </span>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-3 shrink-0 ml-4">
        {activeGenId && !pathname.includes(activeGenId) && (
          <Link
            href={`/generasi/${activeGenId}`}
            className="flex items-center gap-2 px-2.5 py-1 text-xs border border-[var(--accent)] text-[var(--accent-text)] hover:bg-[var(--accent)]/10 transition-colors select-none font-medium"
            title={t.shell.topbar.debatBerlangsungJudul}
          >
            <span>{t.shell.topbar.debatBerlangsung}</span>
          </Link>
        )}

      </div>
    </header>
  );
}
