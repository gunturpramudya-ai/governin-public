"use client";

import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  BarChart3,
  CheckCircle2,
  Search,
  ShieldAlert,
  TrendingDown,
  Users,
} from "lucide-react";
import { useGovernanceStore } from "@/context/GovernanceStore";
import { getNPLFMeta } from "@/lib/cobit-engine";
import CobitRadarChart from "@/components/charts/CobitRadarChart";
import { CobitDomain } from "@/types/cobit";

const DOMAIN_FILTERS: Array<"ALL" | CobitDomain> = [
  "ALL",
  "EDM",
  "APO",
  "BAI",
  "DSS",
  "MEA",
];

export default function ExecutiveDashboardPage() {
  const { records, capaList, activeSkep } = useGovernanceStore();
  const [domainFilter, setDomainFilter] = useState<"ALL" | CobitDomain>("ALL");
  const [unitFilter, setUnitFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const metrics = useMemo(() => {
    const count = records.length || 1;
    const avgClaim = Number(
      (records.reduce((s, r) => s + r.claimScore, 0) / count).toFixed(1)
    );
    const avgVerified = Number(
      (records.reduce((s, r) => s + r.verifiedScore, 0) / count).toFixed(1)
    );
    const optimismGap = Number((avgClaim - avgVerified).toFixed(1));
    const openCapas = capaList.filter(
      (c) => c.status !== "VERIFIED_CLOSED"
    ).length;
    const waivedCount = capaList.filter(
      (c) => c.status === "RISK_WAIVED"
    ).length;
    const targetMetCount = records.filter(
      (r) => r.achievedLevel >= r.targetLevel
    ).length;

    return {
      avgClaim,
      avgVerified,
      optimismGap,
      openCapas,
      waivedCount,
      targetMetCount,
      totalObjectives: records.length,
    };
  }, [records, capaList]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      const matchDomain = domainFilter === "ALL" || r.domain === domainFilter;
      const matchUnit =
        unitFilter === "ALL" ||
        r.resolvedUnitCodes.includes(unitFilter) ||
        r.targetOrgCodes.includes(unitFilter);
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        r.objectiveId.toLowerCase().includes(q) ||
        r.objectiveName.toLowerCase().includes(q) ||
        r.resolvedUnitLabel.toLowerCase().includes(q) ||
        r.resolvedUnitCodes.some((c) => c.toLowerCase().includes(q));
      return matchDomain && matchUnit && matchSearch;
    });
  }, [records, domainFilter, unitFilter, searchQuery]);

  return (
    <div className="space-y-7">
      {/* Page Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-lg">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-indigo-200 text-xs font-medium mb-3 ring-1 ring-white/15">
              <Users className="h-3.5 w-3.5" />
              {ACTIVE_ORG_PROFILE.orgShortName} • {ACTIVE_ORG_PROFILE.directorateName} ({activeSkep.skepNumber})
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Executive COBIT 2019 Command Center
            </h1>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Memantau kesenjangan antara <strong>Klaim Pra-Survei Departemen</strong> dengan{" "}
              <strong>Fakta Bukti Wawancara</strong> yang diverifikasi oleh{" "}
              <span className="text-indigo-300 font-semibold">
                {ACTIVE_ORG_PROFILE.governanceUnitName} ({ACTIVE_ORG_PROFILE.governanceUnitCode})
              </span>
              .
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0 print:hidden">
            <Link
              href="/workbench"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-semibold shadow-md shadow-indigo-950/50 transition"
            >
              Mulai Sesi Wawancara
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/org-map"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold ring-1 ring-white/20 transition"
            >
              Struktur & Piagam Organisasi
            </Link>
          </div>
        </div>
      </div>

      {/* 4 Bento KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Klaim Pra-Survei
            </span>
            <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
              <BarChart3 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">
              {metrics.avgClaim}%
            </span>
            <span className="text-xs font-medium text-indigo-600">
              Persepsi Mandiri
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-500 transition-all duration-500"
              style={{ width: `${metrics.avgClaim}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Rata-rata jawaban awal responden sebelum uji petik bukti
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Skor Terverifikasi
            </span>
            <div className="p-2 rounded-lg bg-sky-50 text-sky-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">
              {metrics.avgVerified}%
            </span>
            <span className="text-xs font-semibold text-sky-700">
              {metrics.targetMetCount}/{metrics.totalObjectives} Lulus Target
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-sky-500 transition-all duration-500"
              style={{ width: `${metrics.avgVerified}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Bobot 40% keberadaan SOP + 60% konsistensi rekaman bukti
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Optimism Gap
            </span>
            <div className="p-2 rounded-lg bg-amber-50 text-amber-600">
              <TrendingDown className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-amber-600">
              {metrics.optimismGap > 0 ? `+${metrics.optimismGap}%` : `${metrics.optimismGap}%`}
            </span>
            <span className="text-xs font-medium text-amber-700">
              Bias Klaim vs Fakta
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-500 transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, metrics.optimismGap * 2))}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Menunjukkan proses berjalan ad-hoc tanpa dokumentasi standar
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              CAPA &amp; Risk Waiver
            </span>
            <div className="p-2 rounded-lg bg-rose-50 text-rose-600">
              <ShieldAlert className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-slate-900">
              {metrics.openCapas}
            </span>
            <span className="text-xs font-medium text-rose-600">
              {metrics.waivedCount} Waiver Aktif
            </span>
          </div>
          <div className="mt-3 flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
              <Award className="h-3 w-3" /> Benchmark Terbaik: MEA03 ({ACTIVE_ORG_PROFILE.pkiUnitCode})
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Rekomendasi perbaikan SOP &amp; kontrol lintas departemen
          </p>
        </div>
      </section>

      {/* Bento Visualization Row: Radar Chart + Critical Hotspots */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-soft p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Peta Radar Kapabilitas COBIT 2019
              </h2>
              <p className="text-xs text-slate-500">
                Visualisasi dinamis — perubahan skor di Workbench otomatis memperbarui grafik ini
              </p>
            </div>
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20 self-start">
              Gate Level Naik: &gt;85% (Rating F)
            </span>
          </div>
          <CobitRadarChart records={filteredRecords.length > 0 ? filteredRecords : records} />
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-soft p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Titik Rawan Struktural Prioritas
                </h2>
                <p className="text-xs text-slate-500">
                  Klik kartu untuk langsung memverifikasi di Meja Wawancara
                </p>
              </div>
              <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
            </div>

            <div className="space-y-3">
              {records
                .slice()
                .sort((a, b) => a.verifiedScore - b.verifiedScore)
                .slice(0, 4)
                .map((item) => {
                  const meta = getNPLFMeta(item.verifiedRating);
                  return (
                    <Link
                      key={item.activityId}
                      href={`/workbench?unit=${item.resolvedUnitCodes[0]}&act=${item.activityId}`}
                      className="block p-3.5 rounded-xl border border-slate-200/90 hover:border-indigo-300 hover:bg-indigo-50/30 transition group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                            {item.objectiveId}
                          </span>
                          <span className="text-xs font-semibold text-slate-800 truncate">
                            {item.resolvedUnitLabel}
                          </span>
                        </div>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${meta.badgeClass}`}
                        >
                          {item.verifiedScore}% ({item.verifiedRating})
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">
                        {item.translatedPrompt}
                      </p>
                      <div className="mt-2 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">
                          Kapabilitas Saat Ini:{" "}
                          <strong className="text-slate-800">
                            Level {item.achievedLevel}
                          </strong>{" "}
                          (Target Lvl {item.targetLevel})
                        </span>
                        <span className="font-semibold text-indigo-600 group-hover:translate-x-0.5 transition">
                          Uji Bukti &rarr;
                        </span>
                      </div>
                    </Link>
                  );
                })}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Matrix Table */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-soft overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Matriks Evaluasi Objektif COBIT 2019 &amp; Status Sequential Gate
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Suatu objektif wajib mencapai Rating F (&gt;85%) pada level berjalan sebelum membuka level kapabilitas berikutnya
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="ALL">Semua Unit</option>
              {activeSkep.units
                .filter((u) => u.unitType !== "DIVISION")
                .map((u) => (
                  <option key={u.code} value={u.code}>
                    [{u.code}] {u.shortName}
                  </option>
                ))}
            </select>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode / unit..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>
            <div className="flex items-center bg-slate-100 p-1 rounded-lg">
              {DOMAIN_FILTERS.map((dom) => (
                <button
                  key={dom}
                  onClick={() => setDomainFilter(dom)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                    domainFilter === dom
                      ? "bg-white text-indigo-700 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {dom}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-5">Objektif COBIT</th>
                <th className="py-3.5 px-4">Unit Responden</th>
                <th className="py-3.5 px-4 w-56">Klaim vs. Verifikasi</th>
                <th className="py-3.5 px-4">Rating ISO</th>
                <th className="py-3.5 px-4">Level Kapabilitas</th>
                <th className="py-3.5 px-5 text-right print:hidden">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 text-sm">
              {filteredRecords.map((row) => {
                const meta = getNPLFMeta(row.verifiedRating);
                const gap = Number((row.claimScore - row.verifiedScore).toFixed(1));
                const passedTarget = row.achievedLevel >= row.targetLevel;

                return (
                  <tr
                    key={row.activityId}
                    className="hover:bg-slate-50/70 transition"
                  >
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20">
                          {row.objectiveId}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-400">
                          {row.domain}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-slate-800 mt-1">
                        {row.objectiveName}
                      </p>
                    </td>

                    <td className="py-4 px-4">
                      <p className="text-xs font-semibold text-slate-800">
                        {row.resolvedUnitLabel}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {row.resolvedUnitCodes.join(" • ")} • {row.functionalScopeId}
                      </p>
                    </td>

                    <td className="py-4 px-4">
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-500">
                            Klaim: <strong>{row.claimScore}%</strong>
                          </span>
                          <span className="text-slate-900 font-semibold">
                            Bukti: {row.verifiedScore}%
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100 relative overflow-hidden">
                          <div
                            className="absolute inset-y-0 left-0 bg-indigo-200 rounded-full"
                            style={{ width: `${row.claimScore}%` }}
                          />
                          <div
                            className="absolute inset-y-0 left-0 bg-sky-600 rounded-full transition-all duration-300"
                            style={{ width: `${row.verifiedScore}%` }}
                          />
                        </div>
                        {gap > 15 && (
                          <p className="text-[10px] text-amber-700 font-medium">
                            Selisih optimisme -{gap}%
                          </p>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${meta.badgeClass}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                        {row.verifiedRating} • {meta.label.split(" ")[0]}
                      </span>
                    </td>

                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                            passedTarget
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-800"
                          }`}
                        >
                          Lvl {row.achievedLevel} / Target {row.targetLevel}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-5 text-right print:hidden">
                      <Link
                        href={`/workbench?unit=${row.resolvedUnitCodes[0]}&act=${row.activityId}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition"
                      >
                        Wawancara
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
