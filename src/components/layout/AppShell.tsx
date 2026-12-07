"use client";

import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarRange,
  FilePlus2,
  Building2,
  CheckCircle2,
  Database,
  FileSignature,
  GitBranch,
  HardDrive,
  History,
  Info,
  LayoutDashboard,
  Link2,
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
import { useGovernanceStore } from "@/context/GovernanceStore";
import { isGovernanceOperator } from "@/lib/auth";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Executive Command",
    sublabel: "Radar COBIT 2019 & Gap",
    icon: LayoutDashboard,
  },
  {
    href: "/campaigns",
    label: "Periode Semester",
    sublabel: "Multi-Campaign & Tren",
    icon: CalendarRange,
  },
  {
    href: "/design-factors",
    label: "Target & Design Factors",
    sublabel: "Set Target Direktorat Lvl 1–5",
    icon: SlidersHorizontal,
  },
  {
    href: "/question-bank",
    label: "Bank Pertanyaan COBIT",
    sublabel: "Editor Kuesioner Mandiri Web",
    icon: FilePlus2,
  },
  {
    href: "/my-unit",
    label: "Workspace Unit Saya",
    sublabel: "Survei, Tupoksi & CAPA Unit",
    icon: Building2,
  },
  {
    href: "/workbench",
    label: "Interview Workbench",
    sublabel: `Meja Verifikasi ${ACTIVE_ORG_PROFILE.governanceUnitCode} (Lvl 0–5)`,
    icon: SplitSquareHorizontal,
  },
  {
    href: "/evidence-vault",
    label: "Evidence Vault S3",
    sublabel: "Upload PDF/Gambar & SHA-256",
    icon: HardDrive,
  },
  {
    href: "/berita-acara",
    label: "Berita Acara Resmi",
    sublabel: "Rapor Kapabilitas & Segel TTE",
    icon: FileSignature,
  },
  {
    href: "/capa",
    label: "CAPA & Risk Waiver",
    sublabel: "Tindak Lanjut & Pengecualian",
    icon: ShieldAlert,
  },
  {
    href: "/audit-trail",
    label: "Live Audit Trail",
    sublabel: "Log Imutabel PostgreSQL WORM",
    icon: History,
  },
  {
    href: "/org-map",
    label: "Struktur & Tupoksi SKEP",
    sublabel: `Struktur ${ACTIVE_ORG_PROFILE.primaryCharterNumber}`,
    icon: Network,
  },
  {
    href: "/guide",
    label: "Buku Panduan & Akun",
    sublabel: "SOP Pengoperasian Sistem",
    icon: BookOpen,
  },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const {
    currentUser,
    dbConnected,
    isSyncing,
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

  if (pathname?.startsWith("/login")) {
    return (
      <>
        {children}
        <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="pointer-events-auto bg-slate-900 text-white p-4 rounded-xl shadow-xl border border-slate-700/80 flex items-start gap-3"
            >
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold">{t.title}</p>
                {t.description && (
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    {t.description}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </>
    );
  }

  const avgVerified = Number(
    (
      records.reduce((acc, r) => acc + r.verifiedScore, 0) /
      (records.length || 1)
    ).toFixed(1)
  );
  const openCapaCount = capaList.filter(
    (c) => c.status !== "VERIFIED_CLOSED"
  ).length;
  const isAdminGpo = isGovernanceOperator(currentUser?.role);

  const handleCopyMagicLink = () => {
    const unitSlug = (currentUser?.unitCode ?? ACTIVE_ORG_PROFILE.governanceUnitCode.toLowerCase()).toLowerCase();
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/survey/token-${unitSlug}`
        : `http://localhost:3000/survey/token-${unitSlug}`;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(url);
    }
    pushToast(
      "Tautan Survei Tersalin",
      `Tautan pra-survei (${activeSkep.skepNumber}) terhubung langsung ke PostgreSQL.`,
      "info"
    );
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between overflow-y-auto">
      <div>
        <div className="px-5 pt-5 pb-4 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 via-blue-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/25 shrink-0">
              <ShieldCheck className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg tracking-tight text-white">
                  GOVERNIN
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/30">
                  v3.9
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {ACTIVE_ORG_PROFILE.sidebarSubtitle}
              </p>
            </div>
          </div>
        </div>

        <div className="px-3 py-4">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500 mb-2">
            Menu Navigasi Utama
          </p>
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname?.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`group flex items-center justify-between px-3 py-2 rounded-xl transition-all duration-150 ${
                    isActive
                      ? "bg-gradient-to-r from-indigo-600/95 to-blue-600/90 text-white shadow-md shadow-indigo-950/50"
                      : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive
                          ? "text-white"
                          : "text-slate-400 group-hover:text-indigo-400"
                      }`}
                    />
                    <div className="truncate">
                      <p className="text-xs sm:text-sm font-medium leading-tight truncate">
                        {item.label}
                      </p>
                      <p
                        className={`text-[10px] truncate mt-0.5 ${
                          isActive ? "text-indigo-100/90" : "text-slate-500"
                        }`}
                      >
                        {item.sublabel}
                      </p>
                    </div>
                  </div>
                  {item.href === "/capa" && openCapaCount > 0 && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/30"
                      }`}
                    >
                      {openCapaCount}
                    </span>
                  )}
                  {item.href === "/evidence-vault" && evidenceCount > 0 && (
                    <span
                      className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-cyan-500/15 text-cyan-300"
                      }`}
                    >
                      {evidenceCount}
                    </span>
                  )}
                  {item.href === "/audit-trail" && auditCount > 0 && (
                    <span
                      className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-emerald-500/15 text-emerald-300"
                      }`}
                    >
                      {auditCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Logged-In Department Account Footer Card */}
      <div className="p-3.5 m-3 rounded-2xl bg-slate-900/95 border border-slate-800 space-y-2">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-indigo-300 truncate">
            {currentUser?.threeLinesLabel ?? "Sesi Departemen"}
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 shrink-0">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Aktif
          </span>
        </div>

        <div>
          <p className="text-xs font-bold text-white leading-snug">
            {currentUser
              ? `[${currentUser.unitCode}] ${currentUser.unitName}`
              : "Memuat Akun..."}
          </p>
          <p className="text-[11px] text-slate-400 font-mono truncate mt-0.5">
            {currentUser?.email ?? "—"}
          </p>
        </div>

        <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px]">
          <span className="text-slate-400">Rata-Rata: {avgVerified}%</span>
          <button
            type="button"
            onClick={logoutSession}
            className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200 font-semibold transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            Ganti Akun
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-obsidian text-slate-100 border-r border-slate-800/80 z-30 print:hidden">
        {renderSidebarContent()}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex print:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-obsidian text-slate-100 h-full z-10 flex flex-col">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              aria-label="Tutup menu"
            >
              <X className="h-5 w-5" />
            </button>
            {renderSidebarContent()}
          </div>
        </div>
      )}

      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 py-3.5 print:hidden">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                aria-label="Buka navigasi"
              >
                <Menu className="h-5 w-5" />
              </button>

              {skepVersions.length > 1 ? (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-50/90 border border-indigo-200/80">
                  <GitBranch className="h-3.5 w-3.5 text-indigo-700 shrink-0" />
                  <select
                    value={activeSkep.id}
                    onChange={(e) => setActiveSkepId(e.target.value)}
                    className="bg-transparent text-xs font-bold text-indigo-800 focus:outline-none cursor-pointer"
                  >
                    {skepVersions.map((ver) => (
                      <option key={ver.id} value={ver.id}>
                        {ver.skepNumber}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200/70">
                  <GitBranch className="h-3.5 w-3.5 text-indigo-600" />
                  {activeSkep.skepNumber}
                </span>
              )}

              {/* Live Multi-User PostgreSQL Status Pill */}
              <button
                type="button"
                onClick={() => refreshFromServer(false)}
                title="Klik untuk sinkronisasi ulang dari PostgreSQL"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                  dbConnected
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                    : "bg-amber-50 text-amber-800 border-amber-200"
                }`}
              >
                <Database className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {dbConnected
                    ? isSyncing
                      ? "Menyimpan ke PostgreSQL..."
                      : "PostgreSQL Live Sync"
                    : "Mode Fallback Lokal"}
                </span>
                <RefreshCw
                  className={`h-3 w-3 ${isSyncing ? "animate-spin" : ""}`}
                />
              </button>

              {currentUser && (
                <span className="hidden xl:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800">
                  [{currentUser.unitCode}] {currentUser.unitName}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyMagicLink}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 shadow-sm transition"
              >
                <Link2 className="h-3.5 w-3.5 text-indigo-600" />
                <span className="hidden sm:inline">Magic-Link</span>
              </button>
              <button
                onClick={() => typeof window !== "undefined" && window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 shadow-sm transition"
              >
                <Printer className="h-3.5 w-3.5 text-slate-600" />
                <span className="hidden sm:inline">Cetak</span>
              </button>
              {isAdminGpo && (
                <button
                  onClick={resetDemoData}
                  title="Reset database operasional ke skor awal SK-DIR/010"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                onClick={logoutSession}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-7xl w-full mx-auto print:p-0 print:max-w-none">
          {children}
        </main>
      </div>

      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0 print:hidden">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto bg-slate-900 text-white p-4 rounded-xl shadow-xl border border-slate-700/80 flex items-start gap-3"
          >
            {t.tone === "warning" ? (
              <ShieldAlert className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            ) : t.tone === "info" ? (
              <Info className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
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
              onClick={() => dismissToast(t.id)}
              className="text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
