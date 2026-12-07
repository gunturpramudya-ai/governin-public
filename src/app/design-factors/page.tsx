"use client";

import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Compass,
  Layers,
  SlidersHorizontal,
  Sparkles,
  Target,
  Zap,
} from "lucide-react";
import { useGovernanceStore } from "@/context/GovernanceStore";
import { isGovernanceOperator } from "@/lib/auth";
import {
  COBIT_CAPABILITY_LEVELS,
  DESIGN_FACTOR_PRESETS,
} from "@/lib/design-factors";
import DesignFactorChart from "@/components/charts/DesignFactorChart";
import { TargetCapabilityLevel } from "@/types/cobit";

const TARGET_LEVEL_CHOICES: TargetCapabilityLevel[] = [1, 2, 3, 4, 5];

export default function DesignFactorsStudioPage() {
  const {
    currentUser,
    activeSkep,
    designFactors,
    recommendations,
    records,
    updateDesignFactors,
    applyDesignFactorPreset,
    applyRecommendedTargets,
    setTargetLevel,
    pushToast,
  } = useGovernanceStore();

  const canEditTargets = isGovernanceOperator(currentUser?.role);
  const [selectedDomain, setSelectedDomain] = useState<string>("ALL");

  const recMap = useMemo(
    () => new Map(recommendations.map((r) => [r.objectiveId, r])),
    [recommendations]
  );

  const filteredRecords = useMemo(() => {
    if (selectedDomain === "ALL") return records;
    return records.filter((r) => r.domain === selectedDomain);
  }, [records, selectedDomain]);

  const handleManualTargetClick = (
    activityId: string,
    objectiveId: string,
    unitLabel: string,
    lvl: TargetCapabilityLevel
  ) => {
    if (!canEditTargets) {
      pushToast(
        "Mode Baca Transparansi",
        `Hanya akun [${ACTIVE_ORG_PROFILE.governanceUnitCode}] ${ACTIVE_ORG_PROFILE.governanceUnitName} yang berwenang mengubah Target Direktorat.`,
        "warning"
      );
      return;
    }
    setTargetLevel(
      activityId,
      lvl,
      "ACTIVITY",
      `Ditetapkan oleh ${ACTIVE_ORG_PROFILE.governanceUnitCode} di Studio Target untuk [${unitLabel}] (Target Level ${lvl})`
    );
    pushToast(
      `Target ${objectiveId} Diperbarui ke Level ${lvl}`,
      `Berlaku untuk unit [${unitLabel}] di seluruh Dashboard & Workbench.`,
      "success"
    );
  };

  return (
    <div className="space-y-7">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-3xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-cyan-300 text-xs font-semibold ring-1 ring-white/15">
              <Compass className="h-3.5 w-3.5" />
              ISACA COBIT 2019 Design Guide • Target Capability Level 1–5
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              COBIT 2019 Design Factors &amp; Target Direktorat Studio
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Menjawab pertanyaan <strong>&ldquo;Darimana angka Target Direktorat ditetapkan?&rdquo;</strong>: sesuaikan profil strategi, risiko, ancaman, kepatuhan regulasi (CA/WebTrust, UU PDP, ISO 27001), dan metode Agile Direktorat Digital Business ({activeSkep.skepNumber}) untuk menghitung rekomendasi <strong>Target Capability Level (Level 1 s.d. Level 5)</strong> secara ilmiah atau menyesuaikannya per unit.
            </p>
          </div>

          {canEditTargets && (
            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => applyRecommendedTargets("STRATEGIC_FULL")}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold shadow-md transition"
              >
                <Zap className="h-4 w-4" />
                Terapkan Target Strategis Penuh (Lvl 1–5)
              </button>
              <button
                type="button"
                onClick={() => applyRecommendedTargets("YEAR1_INTERIM")}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold ring-1 ring-white/20 transition"
              >
                <Target className="h-4 w-4" />
                Terapkan Target Bertahap Tahun 1 (Maks. Lvl 3)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Reference Strip: Full 6 Capability Levels (Level 0 - Level 5) */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-soft p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Referensi Lengkap 6 Tingkat Kapabilitas Proses COBIT 2019 (Level 0 s.d. Level 5 — Berbasis CMMI v2.0)
            </h2>
          </div>
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
            Syarat Kenaikan Sequential Gate: &gt;85% (Rating F)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          {COBIT_CAPABILITY_LEVELS.map((lvl) => (
            <div
              key={lvl.level}
              className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-slate-900 text-cyan-300">
                    Level {lvl.level}
                  </span>
                  <span className="text-[10px] font-bold text-indigo-700">
                    {lvl.shortTag}
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-900 mt-2">
                  {lvl.name}
                </p>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                  {lvl.summary}
                </p>
              </div>
              <p className="text-[10px] font-medium text-slate-400 pt-2 border-t border-slate-200/70">
                {lvl.gateRule}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Design Factors Sliders + Relative Importance Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 6 Cols: Design Factor Sliders */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 shadow-soft p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">
                Parameter COBIT 2019 Design Factors (DF1 – DF9)
              </h2>
            </div>
            <span className="text-[11px] text-slate-400">
              {canEditTargets ? "Mode Edit {ACTIVE_ORG_PROFILE.governanceUnitCode} Aktif" : "Mode Baca"}
            </span>
          </div>

          {/* Preset Selector */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-600">
              Pilih Cepat Skenario Profil Direktorat:
            </p>
            <div className="grid grid-cols-1 gap-2">
              {Object.entries(DESIGN_FACTOR_PRESETS).map(([key, preset]) => (
                <button
                  key={key}
                  type="button"
                  disabled={!canEditTargets}
                  onClick={() => applyDesignFactorPreset(key)}
                  className="text-left p-3 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 disabled:opacity-60 transition"
                >
                  <p className="text-xs font-bold text-slate-900">
                    {preset.label}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {preset.description}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* DF1: Enterprise Strategy */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
              DF1 — Strategi Bisnis Direktorat (Skala 1–5)
            </p>
            {[
              {
                key: "df1GrowthAcquisition" as const,
                label: ACTIVE_ORG_PROFILE.designFactorsMeta.df1GrowthLabel,
              },
              {
                key: "df1InnovationDifferentiation" as const,
                label: "Inovasi Produk Digital (Digital Signature, Document Seal, Data Analytics)",
              },
              {
                key: "df1ClientServiceStability" as const,
                label: "Stabilitas Layanan & Kepercayaan Publik",
              },
            ].map((item) => (
              <div key={item.key} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700">{item.label}</span>
                  <strong className="text-indigo-700">
                    {designFactors[item.key]} / 5
                  </strong>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  disabled={!canEditTargets}
                  value={designFactors[item.key]}
                  onChange={(e) =>
                    updateDesignFactors({ [item.key]: Number(e.target.value) })
                  }
                  className="w-full gov-slider"
                />
              </div>
            ))}
          </div>

          {/* DF3: Risk Profile */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
              DF3 — Profil Eksposur Risiko TI (Skala 1–5)
            </p>
            {[
              {
                key: "df3InvestmentPortfolioRisk" as const,
                label: "Risiko Investasi, Proposal & P&L Proyek",
              },
              {
                key: "df3ProgramDeliveryRisk" as const,
                label: "Risiko Keterlambatan Delivery & Perubahan Rilis",
              },
              {
                key: "df3VendorAllianceRisk" as const,
                label: "Risiko Mitra Aliansi, Vendor Platform & Mitra SOC",
              },
              {
                key: "df3RegulatoryDataComplianceRisk" as const,
                label: ACTIVE_ORG_PROFILE.designFactorsMeta.df3ComplianceLabel,
              },
              {
                key: "df3CyberSecInfrastructureRisk" as const,
                label: ACTIVE_ORG_PROFILE.designFactorsMeta.df3CyberLabel,
              },
            ].map((item) => (
              <div key={item.key} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700">{item.label}</span>
                  <strong className="text-indigo-700">
                    {designFactors[item.key]} / 5
                  </strong>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  disabled={!canEditTargets}
                  value={designFactors[item.key]}
                  onChange={(e) =>
                    updateDesignFactors({ [item.key]: Number(e.target.value) })
                  }
                  className="w-full gov-slider"
                />
              </div>
            ))}
          </div>

          {/* DF5, DF6, DF7, DF8, DF9 */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
              DF5 – DF9 — Ancaman, Regulasi, Sourcing &amp; Metode Kerja
            </p>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-700">
                  DF5 — Lanskap Ancaman Siber Tinggi (% High Threat)
                </span>
                <strong className="text-rose-600">
                  {designFactors.df5HighThreatPct}%
                </strong>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                disabled={!canEditTargets}
                value={designFactors.df5HighThreatPct}
                onChange={(e) =>
                  updateDesignFactors({ df5HighThreatPct: Number(e.target.value) })
                }
                className="w-full gov-slider"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-700">
                  DF6 — Tuntutan Kepatuhan Regulasi Ketat (% High Compliance)
                </span>
                <strong className="text-indigo-700">
                  {designFactors.df6HighCompliancePct}%
                </strong>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                disabled={!canEditTargets}
                value={designFactors.df6HighCompliancePct}
                onChange={(e) =>
                  updateDesignFactors({
                    df6HighCompliancePct: Number(e.target.value),
                  })
                }
                className="w-full gov-slider"
              />
            </div>

            {[
              {
                key: "df7StrategicItRole" as const,
                label: "DF7 — Peran Strategis TI sebagai Inti Bisnis (1–5)",
              },
              {
                key: "df8OutsourcingAllianceIntensity" as const,
                label: "DF8 — Ketergantungan Mitra / Vendor / Cloud (1–5)",
              },
              {
                key: "df9AgileDevopsAdoption" as const,
                label: "DF9 — Intensitas Metode Kerja Agile / Agile Tribes (TRB) (1–5)",
              },
            ].map((item) => (
              <div key={item.key} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700">{item.label}</span>
                  <strong className="text-indigo-700">
                    {designFactors[item.key]} / 5
                  </strong>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  disabled={!canEditTargets}
                  value={designFactors[item.key]}
                  onChange={(e) =>
                    updateDesignFactors({ [item.key]: Number(e.target.value) })
                  }
                  className="w-full gov-slider"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Right 6 Cols: Live Relative Importance Chart */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 shadow-soft p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Hasil Skor Kepentingan Relatif &amp; Rekomendasi Target Level
              </h2>
              <p className="text-xs text-slate-500">
                Ambang COBIT 2019: &ge;85 &rarr; Lvl 5 • &ge;65 &rarr; Lvl 4 • &ge;40 &rarr; Lvl 3 • &ge;15 &rarr; Lvl 2
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700">
              <Sparkles className="h-3.5 w-3.5" />
              Real-Time Matrix
            </span>
          </div>

          <DesignFactorChart recommendations={recommendations} />

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
            <strong>Cara Membaca Grafik:</strong> Geser slider Design Factors di sebelah kiri untuk melihat perubahan skor prioritas objektif secara langsung. Klik tombol{" "}
            <strong>Terapkan Target Strategis Penuh (Lvl 1–5)</strong> di bagian atas halaman jika ingin langsung mengadopsi hasil perhitungan ini sebagai Target Direktorat, atau sesuaikan satu per satu pada tabel di bawah.
          </div>
        </div>
      </section>

      {/* Manual & Granular Per-Unit Target Level Override Table (Level 1 to Level 5) */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-soft overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Penetapan Target Direktorat per Unit &amp; Objektif (Level 1 s.d. Level 5)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {ACTIVE_ORG_PROFILE.governanceUnitCode} dapat menetapkan angka Target Direktorat secara spesifik (L1–L5) pada masing-masing proses unit kerja
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl">
            {["ALL", "EDM", "APO", "BAI", "DSS", "MEA"].map((dom) => (
              <button
                key={dom}
                type="button"
                onClick={() => setSelectedDomain(dom)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  selectedDomain === dom
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {dom}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500">
                <th className="py-3.5 px-5">Objektif &amp; Dasar Penetapan</th>
                <th className="py-3.5 px-4">Unit Pemegang</th>
                <th className="py-3.5 px-4">Rekomendasi DF</th>
                <th className="py-3.5 px-4">Capaian Saat Ini</th>
                <th className="py-3.5 px-4">Set Target Direktorat (1–5)</th>
                <th className="py-3.5 px-5 text-right">Uji Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {filteredRecords.map((row) => {
                const rec = recMap.get(row.objectiveId);
                const met = row.achievedLevel >= row.targetLevel;

                return (
                  <tr key={row.activityId} className="hover:bg-slate-50/70">
                    <td className="py-4 px-5 max-w-md">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                          {row.objectiveId}
                        </span>
                        <span className="font-semibold text-slate-900 text-xs">
                          {row.objectiveName}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {row.targetRationale}
                      </p>
                    </td>

                    <td className="py-4 px-4">
                      <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-slate-900 text-cyan-300">
                        {row.resolvedUnitCodes.join(", ")}
                      </span>
                      <span className="block text-[11px] text-slate-600 mt-1">
                        {row.resolvedUnitLabel}
                      </span>
                    </td>

                    <td className="py-4 px-4 text-xs">
                      {rec ? (
                        <div>
                          <span className="font-bold text-indigo-700">
                            Strategis: Lvl {rec.recommendedStrategicTarget}
                          </span>
                          <span className="block text-[11px] text-slate-500">
                            Skor DF: +{rec.relativeImportance} (Thn 1: Lvl{" "}
                            {rec.recommendedInterimTarget})
                          </span>
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>

                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg ${
                          met
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {met && <CheckCircle2 className="h-3.5 w-3.5" />}
                        Level {row.achievedLevel} ({row.verifiedScore}%)
                      </span>
                    </td>

                    <td className="py-4 px-4">
                      <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                        {TARGET_LEVEL_CHOICES.map((lvl) => {
                          const active = row.targetLevel === lvl;
                          return (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() =>
                                handleManualTargetClick(
                                  row.activityId,
                                  row.objectiveId,
                                  row.resolvedUnitCodes.join(","),
                                  lvl
                                )
                              }
                              className={`w-8 h-7 rounded-lg text-xs font-extrabold transition ${
                                active
                                  ? "bg-indigo-600 text-white shadow-sm"
                                  : "text-slate-600 hover:bg-white hover:text-slate-900"
                              }`}
                            >
                              L{lvl}
                            </button>
                          );
                        })}
                      </div>
                    </td>

                    <td className="py-4 px-5 text-right">
                      <Link
                        href={`/workbench?unit=${row.resolvedUnitCodes[0]}&act=${row.activityId}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition"
                      >
                        Workbench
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
