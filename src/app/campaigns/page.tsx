"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarRange,
  CheckCircle2,
  FolderKanban,
  Lock,
  Plus,
  RefreshCw,
  TrendingUp,
  Unlock,
} from "lucide-react";
import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import { useGovernanceStore } from "@/context/GovernanceStore";
import { isGovernanceOperator } from "@/lib/auth";
import {
  CampaignCycleRecord,
  CampaignStatusType,
  compareCampaignSnapshots,
  formatSemesterLabel,
  generateCampaignCode,
  summarizeCampaignMetrics,
} from "@/lib/campaign-manager";

function getStatusBadge(status: CampaignStatusType): {
  label: string;
  cls: string;
} {
  switch (status) {
    case "ACTIVE":
      return {
        label: "Periode Aktif",
        cls: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/25",
      };
    case "LOCKED_ARCHIVED":
      return {
        label: "Terkunci (Arsip Read-Only)",
        cls: "bg-slate-200 text-slate-800",
      };
    default:
      return {
        label: "Draf Persiapan",
        cls: "bg-amber-50 text-amber-800 ring-1 ring-amber-600/20",
      };
  }
}

export default function CampaignsPage() {
  const { currentUser, activeSkep, pushToast } = useGovernanceStore();
  const isGovAdmin = isGovernanceOperator(currentUser?.role);
  const govCode = ACTIVE_ORG_PROFILE.governanceUnitCode;

  const [campaigns, setCampaigns] = useState<CampaignCycleRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [creating, setCreating] = useState<boolean>(false);

  // Create new campaign form state
  const [periodYear, setPeriodYear] = useState<number>(2027);
  const [periodSemester, setPeriodSemester] = useState<1 | 2>(1);
  const [name, setName] = useState<string>(
    "Evaluasi Kapabilitas COBIT 2019 — Semester I-2027"
  );
  const [startDate, setStartDate] = useState<string>("2027-01-04");
  const [endDate, setEndDate] = useState<string>("2027-06-30");
  const [lockPreviousActive, setLockPreviousActive] = useState<boolean>(false);
  const [notes, setNotes] = useState<string>(
    "Siklus evaluasi semesteran untuk memantau progres CAPA dan kenaikan Capability Level lintas unit."
  );

  // Comparison selectors
  const [baseCampaignId, setBaseCampaignId] = useState<string>("");
  const [targetCampaignId, setTargetCampaignId] = useState<string>("");

  const loadCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/campaigns", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const list: CampaignCycleRecord[] = Array.isArray(data.campaigns)
          ? data.campaigns
          : [];
        setCampaigns(list);

        if (list.length >= 2) {
          setBaseCampaignId((prev) => prev || list[0].id);
          setTargetCampaignId((prev) => prev || list[list.length - 1].id);
        } else if (list.length === 1) {
          setBaseCampaignId((prev) => prev || list[0].id);
          setTargetCampaignId((prev) => prev || list[0].id);
        }
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns]);

  const handleSemesterOrYearChange = (yr: number, sem: 1 | 2) => {
    setPeriodYear(yr);
    setPeriodSemester(sem);
    setName(`Evaluasi Kapabilitas COBIT 2019 — ${formatSemesterLabel(yr, sem)}`);
    setStartDate(sem === 1 ? `${yr}-01-04` : `${yr}-07-01`);
    setEndDate(sem === 1 ? `${yr}-06-30` : `${yr}-12-31`);
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isGovAdmin) {
      pushToast(
        `Akses Khusus ${govCode}`,
        `Hanya akun [${govCode}] yang dapat membuka periode / kampanye asesmen baru.`,
        "warning"
      );
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: generateCampaignCode(periodYear, periodSemester),
          name,
          periodYear,
          periodSemester,
          startDate,
          endDate,
          notes,
          lockPreviousActive,
          setAsCurrent: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        pushToast(
          "Gagal Membuat Periode Baru",
          data.message || "Periksa input periode asesmen.",
          "warning"
        );
        return;
      }

      await loadCampaigns();
      pushToast(
        `Periode ${data.campaign.code} Aktif!`,
        `${data.campaign.name} telah tersimpan ke PostgreSQL & dicatat di AuditLog.`,
        "success"
      );
    } catch {
      pushToast("Gangguan Jaringan", "Gagal menghubungi /api/campaigns.", "warning");
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateCampaign = async (
    item: CampaignCycleRecord,
    patch: { status?: CampaignStatusType; setAsCurrent?: boolean }
  ) => {
    if (!isGovAdmin) return;
    try {
      const res = await fetch("/api/campaigns", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item.id,
          ...patch,
        }),
      });
      if (res.ok) {
        await loadCampaigns();
        pushToast(
          `Status ${item.code} Diperbarui`,
          "Perubahan tersimpan permanen di PostgreSQL & Live Audit Trail.",
          "info"
        );
      }
    } catch {
      pushToast("Gagal memperbarui periode", undefined, "warning");
    }
  };

  const prevCampaign = useMemo(
    () => campaigns.find((c) => c.id === baseCampaignId) ?? null,
    [campaigns, baseCampaignId]
  );

  const currCampaign = useMemo(
    () =>
      campaigns.find((c) => c.id === targetCampaignId) ??
      campaigns[campaigns.length - 1] ??
      null,
    [campaigns, targetCampaignId]
  );

  const comparisonRows = useMemo(() => {
    if (!currCampaign) return [];
    return compareCampaignSnapshots(prevCampaign, currCampaign);
  }, [prevCampaign, currCampaign]);

  const currMetrics = useMemo(
    () =>
      currCampaign
        ? summarizeCampaignMetrics(currCampaign.snapshot)
        : {
            objectiveCount: 0,
            avgClaim: 0,
            avgVerified: 0,
            avgLevel: 0,
            targetMetCount: 0,
            openCapaCount: 0,
          },
    [currCampaign]
  );

  const prevMetrics = useMemo(
    () =>
      prevCampaign ? summarizeCampaignMetrics(prevCampaign.snapshot) : null,
    [prevCampaign]
  );

  return (
    <div className="space-y-7">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-3xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-cyan-300 text-xs font-semibold ring-1 ring-white/15">
              <CalendarRange className="h-3.5 w-3.5" />
              Multi-Campaign Semester Management • {activeSkep.skepNumber}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Manajemen Periode / Kampanye Asesmen Semester
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Kelola siklus evaluasi berkala lintas semester (misalnya <strong>Semester II-2026</strong> vs <strong>Semester I-2027</strong>), kunci periode yang telah selesai sebagai arsip <em>read-only</em>, dan bandingkan kenaikan skor verifikasi serta <em>Capability Level</em> antar-periode.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadCampaigns()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold ring-1 ring-white/20 transition self-start"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Segarkan Periode
          </button>
        </div>
      </div>

      {/* Create New Semester Campaign + Existing Periods List */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 5 Cols: Create New Semester Cycle */}
        <form
          onSubmit={handleCreateCampaign}
          className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-soft p-6 space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Plus className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Buka Periode / Kampanye Semester Baru
            </h2>
          </div>

          {!isGovAdmin && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <strong>Mode Baca:</strong> Login sebagai <strong>{govCode}</strong>{" "}
              untuk membuat atau mengunci periode asesmen semester.
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Semester
              </label>
              <select
                value={periodSemester}
                onChange={(e) =>
                  handleSemesterOrYearChange(
                    periodYear,
                    Number(e.target.value) === 2 ? 2 : 1
                  )
                }
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-bold"
              >
                <option value={1}>Semester I (Jan – Jun)</option>
                <option value={2}>Semester II (Jul – Des)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Tahun Periode
              </label>
              <input
                type="number"
                min={2025}
                max={2035}
                value={periodYear}
                onChange={(e) =>
                  handleSemesterOrYearChange(
                    Number(e.target.value) || 2027,
                    periodSemester
                  )
                }
                className="w-full p-2.5 rounded-xl border border-slate-200 font-mono font-bold"
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="block font-bold text-slate-700 mb-1">
              Nama Kampanye Asesmen
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 font-semibold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Tanggal Mulai
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Tanggal Berakhir
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="block font-bold text-slate-700 mb-1">
              Catatan Siklus / Lingkup Evaluasi
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200"
            />
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={lockPreviousActive}
              onChange={(e) => setLockPreviousActive(e.target.checked)}
              className="mt-0.5 accent-indigo-600"
            />
            <span className="text-slate-700 leading-relaxed">
              <strong>Kunci Periode Sebelumnya (Arsip Read-Only):</strong>{" "}
              Membekukan periode aktif saat ini sebagai snapshot pembanding sebelum memulai siklus baru.
            </span>
          </label>

          <button
            type="submit"
            disabled={creating || !isGovAdmin}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm transition"
          >
            <Plus className="h-4 w-4" />
            {creating
              ? "Menyimpan Periode Baru..."
              : `Aktifkan ${generateCampaignCode(periodYear, periodSemester)}`}
          </button>
        </form>

        {/* Right 7 Cols: List of Semester Campaigns */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-soft p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <FolderKanban className="h-4 w-4 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">
                Daftar Siklus / Periode Asesmen ({campaigns.length})
              </h2>
            </div>
          </div>

          {loading ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              Memuat daftar kampanye semester dari PostgreSQL...
            </p>
          ) : (
            <div className="space-y-3">
              {campaigns.map((cmp) => {
                const badge = getStatusBadge(cmp.status);
                const m = summarizeCampaignMetrics(cmp.snapshot);

                return (
                  <div
                    key={cmp.id}
                    className={`p-4 rounded-2xl border-2 transition space-y-3 ${
                      cmp.isCurrent
                        ? "border-indigo-600 bg-indigo-50/40"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-slate-900 text-cyan-300">
                          {cmp.code}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        {cmp.isCurrent && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                            PERIODE BERJALAN
                          </span>
                        )}
                      </div>

                      <span className="text-xs font-semibold text-slate-500">
                        {cmp.startDate} s.d. {cmp.endDate}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {cmp.name}
                      </h3>
                      {cmp.notes && (
                        <p className="text-xs text-slate-600 mt-0.5">
                          {cmp.notes}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200/70">
                      <div>
                        <span className="text-[10px] text-slate-400 block">
                          Rata-Rata Verifikasi
                        </span>
                        <strong className="text-slate-900">
                          {m.avgVerified}%
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">
                          Rata-Rata Klaim
                        </span>
                        <strong className="text-indigo-700">
                          {m.avgClaim}%
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">
                          Avg Capability Lvl
                        </span>
                        <strong className="text-emerald-700">
                          Lvl {m.avgLevel}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">
                          CAPA Terbuka
                        </span>
                        <strong className="text-rose-700">
                          {m.openCapaCount} Tiket
                        </strong>
                      </div>
                    </div>

                    {isGovAdmin && (
                      <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-2">
                          {!cmp.isCurrent && (
                            <button
                              type="button"
                              onClick={() =>
                                void handleUpdateCampaign(cmp, {
                                  setAsCurrent: true,
                                  status:
                                    cmp.status === "LOCKED_ARCHIVED"
                                      ? "ACTIVE"
                                      : cmp.status,
                                })
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Jadikan Periode Aktif
                            </button>
                          )}

                          {cmp.status !== "LOCKED_ARCHIVED" ? (
                            <button
                              type="button"
                              onClick={() =>
                                void handleUpdateCampaign(cmp, {
                                  status: "LOCKED_ARCHIVED",
                                })
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
                            >
                              <Lock className="h-3.5 w-3.5" />
                              Kunci &amp; Arsipkan
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                void handleUpdateCampaign(cmp, {
                                  status: "ACTIVE",
                                })
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold transition"
                            >
                              <Unlock className="h-3.5 w-3.5" />
                              Buka Kembali
                            </button>
                          )}
                        </div>

                        <Link
                          href="/workbench"
                          className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800"
                        >
                          Ke Workbench
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Period-over-Period Trend & Capability Delta Matrix */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-soft overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">
                Perbandingan Kenaikan Skor &amp; Capability Level Antar-Periode
              </h2>
            </div>
            {prevMetrics && currCampaign && (
              <p className="text-xs text-slate-500">
                Rata-rata skor verifikasi:{" "}
                <strong>{prevMetrics.avgVerified}%</strong> &rarr;{" "}
                <strong className="text-emerald-700">
                  {currMetrics.avgVerified}%
                </strong>{" "}
                (Selisih{" "}
                <strong
                  className={
                    currMetrics.avgVerified - prevMetrics.avgVerified >= 0
                      ? "text-emerald-700"
                      : "text-rose-700"
                  }
                >
                  {currMetrics.avgVerified - prevMetrics.avgVerified >= 0
                    ? "+"
                    : ""}
                  {(currMetrics.avgVerified - prevMetrics.avgVerified).toFixed(1)}
                  %
                </strong>
                )
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div>
              <span className="text-slate-500 mr-1.5 font-semibold">
                Acuan Awal:
              </span>
              <select
                value={baseCampaignId}
                onChange={(e) => setBaseCampaignId(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} ({formatSemesterLabel(c.periodYear, c.periodSemester)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="text-slate-500 mr-1.5 font-semibold">
                Periode Pembanding:
              </span>
              <select
                value={targetCampaignId}
                onChange={(e) => setTargetCampaignId(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} ({formatSemesterLabel(c.periodYear, c.periodSemester)})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500">
                <th className="py-3.5 px-5">Objektif &amp; Unit</th>
                <th className="py-3.5 px-4">Skor Acuan</th>
                <th className="py-3.5 px-4">Skor Pembanding</th>
                <th className="py-3.5 px-4">Delta Skor</th>
                <th className="py-3.5 px-4">Level (Acuan &rarr; Kini)</th>
                <th className="py-3.5 px-5 text-right">Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {comparisonRows.map((row) => (
                <tr key={`${row.activityId}-${row.objectiveId}`} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                        {row.objectiveId}
                      </span>
                      <span className="font-semibold text-slate-900 text-xs">
                        {row.objectiveName}
                      </span>
                    </div>
                    <span className="block text-[11px] text-slate-500 mt-0.5">
                      {row.unitLabel}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-700">
                    {row.prevVerifiedScore}%
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-900">
                    {row.currVerifiedScore}%
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`font-mono text-xs font-extrabold px-2 py-0.5 rounded ${
                        row.verifiedDelta >= 0
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {row.verifiedDelta >= 0 ? "+" : ""}
                      {row.verifiedDelta}%
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-bold">
                    L{row.prevLevel} &rarr; L{row.currLevel}
                    {row.levelDelta > 0 && (
                      <span className="ml-1.5 text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        +{row.levelDelta} Lvl
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-right font-bold text-slate-700">
                    Level {row.targetLevel}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
