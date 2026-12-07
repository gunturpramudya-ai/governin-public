"use client";

import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Building2,
  CalendarRange,
  CheckCircle2,
  Database,
  FilePlus2,
  FileSignature,
  GitBranch,
  HardDrive,
  History,
  Info,
  LayoutDashboard,
  Link2,
  Lock,
  LogOut,
  Menu,
  Network,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  SplitSquareHorizontal,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useGovernanceStore } from "@/context/GovernanceStore";
import { isGovernanceOperator } from "@/lib/auth";
import { buildNavigationGroups, NavItemConfig } from "@/lib/ux-helpers";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

const ICON_MAP: Record<NavItemConfig["iconKey"], LucideIcon> = {
  dashboard: LayoutDashboard,
  myUnit: Building2,
  workbench: SplitSquareHorizontal,
  capa: ShieldAlert,
  vault: HardDrive,
  beritaAcara: FileSignature,
  campaigns: CalendarRange,
  designFactors: SlidersHorizontal,
  questionBank: FilePlus2,
  auditTrail: History,
  orgMap: Network,
  guide: BookOpen,
};

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const {
    currentUser,
    dbConnected,
    isSyncing,
    lastSyncedAt,
    auditCount,
    evidenceCount,
    refreshFromServer,
    logoutSession,
    skepVersions,
    activeSkep,
    setActiveSkepId,
    records,
    capaList,
    toasts,
    dismissToast,
    pushToast,
    resetDemoData,
  } = useGovernanceStore();

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const navGroups = useMemo(
    () =>
      buildNavigationGroups(
        currentUser?.role,
        ACTIVE_ORG_PROFILE.governanceUnitCode,
        activeSkep.skepNumber
      ),
    [currentUser?.role, activeSkep.skepNumber]
  );

  const activeNavItem = useMemo(() => {
    for (const grp of navGroups) {
      for (const item of grp.items) {
        const match =
          item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
        if (match) return item;
      }
    }
    return null;
  }, [navGroups, pathname]);

  const renderToastStack = () => (
    <div
      role="region"
      aria-live="polite"
      aria-label="Notifikasi sistem"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0 print:hidden"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className="pointer-events-auto bg-slate-900 text-white p-3.5 rounded-xl shadow-xl border border-slate-700 flex items-start gap-3"
        >
          {t.tone === "warning" ? (
            <ShieldAlert className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          ) : t.tone === "info" ? (
            <Info className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold">{t.title}</p>
            {t.description && (
              <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                {t.description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Tutup notifikasi"
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );

  if (pathname?.startsWith("/login")) {
    return (
      <>
        {children}
        {renderToastStack()}
      </>
    );
  }

  const avgVerified = Number(
    (records.reduce((acc, r) => acc + r.verifiedScore, 0) / (records.length || 1)).toFixed(1)
  );
  const openCapaCount = capaList.filter((c) => c.status !== "VERIFIED_CLOSED").length;
  const isAdminGpo = isGovernanceOperator(currentUser?.role);
  const syncTimeLabel = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  const handleCopyMagicLink = () => {
    const unitSlug = (
      currentUser?.unitCode ?? ACTIVE_ORG_PROFILE.governanceUnitCode
    ).toLowerCase();
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/survey/token-${unitSlug}`
        : `http://localhost:3000/survey/token-${unitSlug}`;
    navigator.clipboard?.writeText(url);
    pushToast(
      "Tautan Pra-Survei Tersalin",
      `Bagikan tautan ini ke responden unit (${activeSkep.skepNumber}).`,
      "info"
    );
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between overflow-y-auto">
      <div>
        <div className="px-5 pt-5 pb-4 border-b border-slate-800/80">
          <Link href="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 rounded-lg">
            <div className="h-9 w-9 rounded-xl bg-indigo-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5 text-white" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-base tracking-tight text-white">GOVERNIN</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-indigo-300 border border-slate-700">
                  v4.0
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate mt-0.5">{ACTIVE_ORG_PROFILE.sidebarSubtitle}</p>
            </div>
          </Link>
        </div>

        <nav aria-label="Navigasi utama aplikasi" className="px-3 py-4 space-y-5">
          {navGroups.map((group) => (
            <div key={group.sectionTitle} className="space-y-1">
              <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                {group.sectionTitle}
              </p>
              {group.items.map((item) => {
                const Icon = ICON_MAP[item.iconKey];
                const isActive =
                  item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={`group flex items-center justify-between px-3 py-2 rounded-xl transition-colors ${
                      isActive
                        ? "bg-indigo-600 text-white font-semibold"
                        : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        aria-hidden="true"
                        className={`h-4 w-4 shrink-0 ${
                          isActive ? "text-white" : "text-slate-400 group-hover:text-indigo-300"
                        }`}
                      />
                      <div className="truncate">
                        <p className="text-xs font-medium leading-tight truncate">{item.label}</p>
                        <p className={`text-[10px] truncate mt-0.5 ${isActive ? "text-indigo-100" : "text-slate-500"}`}>
                          {item.sublabel}
                        </p>
                      </div>
                    </div>

                    {item.adminOnlyHint && !isAdminGpo && (
                      <Lock
                        aria-label="Mode baca"
                        className={`h-3 w-3 shrink-0 ${isActive ? "text-indigo-200" : "text-slate-600"}`}
                      />
                    )}
                    {item.href === "/capa" && openCapaCount > 0 && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isActive ? "bg-white/20 text-white" : "bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/30"
                        }`}
                      >
                        {openCapaCount}
                      </span>
                    )}
                    {item.href === "/evidence-vault" && evidenceCount > 0 && (
                      <span
                        className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                          isActive ? "bg-white/20 text-white" : "bg-slate-800 text-cyan-300"
                        }`}
                      >
                        {evidenceCount}
                      </span>
                    )}
                    {item.href === "/audit-trail" && auditCount > 0 && (
                      <span
                        className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                          isActive ? "bg-white/20 text-white" : "bg-slate-800 text-emerald-300"
                        }`}
                      >
                        {auditCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <div className="p-3.5 m-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-indigo-300 truncate">
            {currentUser?.threeLinesLabel ?? "Sesi Pengguna"}
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 shrink-0">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Aktif
          </span>
        </div>
        <div>
          <p className="text-xs font-bold text-white leading-snug">
            {currentUser ? `[${currentUser.unitCode}] ${currentUser.unitName}` : "Memuat Akun..."}
          </p>
          <p className="text-[11px] text-slate-400 font-mono truncate mt-0.5">{currentUser?.email ?? "—"}</p>
        </div>
        <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px]">
          <span className="text-slate-400">Rata-Rata: {avgVerified}%</span>
          <button
            type="button"
            onClick={logoutSession}
            className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200 font-semibold transition"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Ganti Akun
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-indigo-600 focus:text-white focus:text-xs focus:font-bold"
      >
        Lewati ke konten utama
      </a>

      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-obsidian text-slate-100 border-r border-slate-800 z-30 print:hidden">
        {renderSidebarContent()}
      </aside>

      {mobileOpen && (
        <div role="dialog" aria-modal="true" aria-label="Menu navigasi" className="fixed inset-0 z-50 lg:hidden flex print:hidden">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-obsidian text-slate-100 h-full z-10 flex flex-col">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              aria-label="Tutup menu navigasi"
            >
              <X className="h-5 w-5" />
            </button>
            {renderSidebarContent()}
          </div>
        </div>
      )}

      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/95 border-b border-slate-200 px-4 sm:px-8 py-3 print:hidden">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
                aria-label="Buka menu navigasi"
              >
                <Menu className="h-5 w-5" />
              </button>

              {activeNavItem && (
                <span className="text-sm font-bold text-slate-900 truncate hidden sm:inline">
                  {activeNavItem.label}
                </span>
              )}
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">|</span>

              {skepVersions.length > 1 ? (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-200">
                  <GitBranch className="h-3.5 w-3.5 text-indigo-600 shrink-0" aria-hidden="true" />
                  <select
                    aria-label="Pilih versi struktur organisasi"
                    value={activeSkep.id}
                    onChange={(e) => setActiveSkepId(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
                  >
                    {skepVersions.map((ver) => (
                      <option key={ver.id} value={ver.id}>
                        {ver.skepNumber}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200/80">
                  <GitBranch className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                  {activeSkep.skepNumber}
                </span>
              )}

              <button
                type="button"
                onClick={() => refreshFromServer(false)}
                title="Klik untuk memuat ulang data terbaru dari PostgreSQL"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                  dbConnected
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                    : "bg-amber-50 text-amber-800 border-amber-200"
                }`}
              >
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">
                  {dbConnected
                    ? isSyncing
                      ? "Menyimpan..."
                      : `PostgreSQL${syncTimeLabel ? ` (${syncTimeLabel})` : ""}`
                    : "Fallback Lokal"}
                </span>
                <RefreshCw aria-hidden="true" className={`h-3 w-3 ${isSyncing ? "animate-spin" : ""}`} />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button type="button" onClick={handleCopyMagicLink} className="gov-btn-secondary py-1.5 min-h-[36px]">
                <Link2 className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                <span className="hidden sm:inline">Link Survei</span>
              </button>
              <button
                type="button"
                onClick={() => typeof window !== "undefined" && window.print()}
                className="gov-btn-secondary py-1.5 min-h-[36px]"
              >
                <Printer className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                <span className="hidden sm:inline">Cetak</span>
              </button>
              {isAdminGpo && (
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(true)}
                  aria-label="Reset data operasional ke baseline"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold text-slate-600 border border-slate-200 hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50 transition"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden xl:inline">Reset Baseline</span>
                </button>
              )}
              <button
                type="button"
                onClick={logoutSession}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          </div>
        </header>

        <main id="main-content" className="flex-1 px-4 sm:px-8 py-6 max-w-7xl w-full mx-auto print:p-0 print:max-w-none">
          {children}
        </main>
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset Data Operasional ke Baseline?"
        description={
          <div className="space-y-2">
            <p>
              Tindakan ini akan mengembalikan seluruh skor klaim survei, skor verifikasi wawancara, parameter Design Factors, dan daftar tiket CAPA ke kondisi baseline <strong>{activeSkep.skepNumber}</strong>.
            </p>
            <p className="text-xs text-slate-500">
              Riwayat pada tabel <strong>AuditLog (WORM)</strong> tetap tersimpan permanen.
            </p>
          </div>
        }
        confirmLabel="Ya, Reset ke Baseline"
        tone="danger"
        onConfirm={() => {
          setConfirmResetOpen(false);
          resetDemoData();
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />

      {renderToastStack()}
    </div>
  );
}
