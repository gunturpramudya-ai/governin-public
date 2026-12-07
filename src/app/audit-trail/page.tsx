"use client";

import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  History,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useGovernanceStore } from "@/context/GovernanceStore";

interface AuditLogEntry {
  id: string;
  actorEmail: string;
  actorUnit: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeState: unknown;
  afterState: unknown;
  createdAt: string;
}

const ACTION_BADGE_STYLE: Record<string, string> = {
  LOGIN_SESSION: "bg-slate-100 text-slate-700",
  SUBMIT_UNIT_SURVEY: "bg-sky-50 text-sky-700 ring-1 ring-sky-600/20",
  VERIFY_INTERVIEW_SCORE:
    "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20",
  SET_TARGET_LEVEL: "bg-amber-50 text-amber-800 ring-1 ring-amber-600/20",
  APPLY_DESIGN_FACTOR_TARGETS:
    "bg-purple-50 text-purple-700 ring-1 ring-purple-600/20",
  UPDATE_DESIGN_FACTORS:
    "bg-purple-50 text-purple-700 ring-1 ring-purple-600/20",
  CREATE_CAPA_TICKET: "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20",
  UPDATE_CAPA_STATUS: "bg-blue-50 text-blue-700 ring-1 ring-blue-600/20",
  APPROVE_RISK_WAIVER: "bg-amber-100 text-amber-900",
  ISSUE_BERITA_ACARA:
    "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/25",
  COUNTERSIGN_BERITA_ACARA:
    "bg-emerald-100 text-emerald-900 ring-1 ring-emerald-600/30",
  UPLOAD_EVIDENCE_S3: "bg-cyan-50 text-cyan-800 ring-1 ring-cyan-600/25",
  VERIFY_EVIDENCE_SHA256: "bg-teal-50 text-teal-800 ring-1 ring-teal-600/25",
  APPROVE_EVIDENCE_GOV: "bg-emerald-100 text-emerald-900 ring-1 ring-emerald-600/30",
  CREATE_COBIT_QUESTION: "bg-indigo-100 text-indigo-900 ring-1 ring-indigo-600/25",
  EDIT_COBIT_QUESTION: "bg-sky-100 text-sky-900 ring-1 ring-sky-600/25",
  DELETE_COBIT_QUESTION: "bg-rose-100 text-rose-900 ring-1 ring-rose-600/25",
  RESET_COBIT_QUESTION_DEFAULT: "bg-amber-100 text-amber-900 ring-1 ring-amber-600/25",
  CREATE_ASSESSMENT_CAMPAIGN: "bg-indigo-100 text-indigo-900 ring-1 ring-indigo-600/25",
  LOCK_CAMPAIGN_PERIOD: "bg-amber-100 text-amber-900 ring-1 ring-amber-600/25",
  UPDATE_CAMPAIGN_PERIOD: "bg-sky-100 text-sky-900 ring-1 ring-sky-600/25",
  VERIFY_WORM_PROTECTION: "bg-slate-900 text-cyan-300",
};

export default function LiveAuditTrailPage() {
  const { activeSkep, pushToast } = useGovernanceStore();

  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [testingWorm, setTestingWorm] = useState<boolean>(false);

  const [unitFilter, setUnitFilter] = useState<string>("ALL");
  const [actionFilter, setActionFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchAuditLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (unitFilter !== "ALL") params.set("unit", unitFilter);
      if (actionFilter !== "ALL") params.set("action", actionFilter);
      if (searchQuery.trim()) params.set("q", searchQuery.trim());
      params.set("limit", "200");

      const res = await fetch(`/api/audit-logs?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setLogs(Array.isArray(data.logs) ? data.logs : []);
        setTotalCount(Number(data.totalCount || 0));
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, [unitFilter, actionFilter, searchQuery]);

  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  const stats = useMemo(() => {
    const verifyCount = logs.filter(
      (l) => l.action === "VERIFY_INTERVIEW_SCORE"
    ).length;
    const surveyCount = logs.filter(
      (l) => l.action === "SUBMIT_UNIT_SURVEY"
    ).length;
    const baAndCapaCount = logs.filter(
      (l) =>
        l.action.includes("CAPA") ||
        l.action.includes("BERITA_ACARA") ||
        l.action.includes("WAIVER")
    ).length;
    return { verifyCount, surveyCount, baAndCapaCount };
  }, [logs]);

  const handleTestWormProtection = async () => {
    setTestingWorm(true);
    try {
      const res = await fetch("/api/audit-logs", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.triggerActive) {
        pushToast(
          "Trigger WORM PostgreSQL Terverifikasi Aktif!",
          data.message,
          "success"
        );
      } else {
        pushToast(
          "Hasil Uji Trigger AuditLog",
          data.message || "Periksa koneksi PostgreSQL.",
          "warning"
        );
      }
      await fetchAuditLogs();
    } catch {
      pushToast(
        "Gagal Menguji Trigger",
        "Pastikan container PostgreSQL sedang berjalan.",
        "warning"
      );
    } finally {
      setTestingWorm(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "ID",
      "Waktu_WIB",
      "Unit_Code",
      "Actor_Email",
      "Action",
      "Entity_Type",
      "Entity_ID",
      "After_State",
    ];
    const rows = logs.map((l) => [
      l.id,
      new Date(l.createdAt).toISOString(),
      l.actorUnit,
      l.actorEmail,
      l.action,
      l.entityType,
      l.entityId,
      JSON.stringify(l.afterState ?? {}).replace(/"/g, '""'),
    ]);
    const csvContent =
      [headers.join(","), ...rows.map((r) => r.map((c) => `"${c}"`).join(","))].join(
        "\n"
      );

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `governin-audit-trail-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const uniqueActions = [
    "ALL",
    "LOGIN_SESSION",
    "SUBMIT_UNIT_SURVEY",
    "VERIFY_INTERVIEW_SCORE",
    "SET_TARGET_LEVEL",
    "APPLY_DESIGN_FACTOR_TARGETS",
    "CREATE_CAPA_TICKET",
    "UPDATE_CAPA_STATUS",
    "APPROVE_RISK_WAIVER",
    "UPLOAD_EVIDENCE_S3",
    "VERIFY_EVIDENCE_SHA256",
    "APPROVE_EVIDENCE_GOV",
    "ISSUE_BERITA_ACARA",
    "COUNTERSIGN_BERITA_ACARA",
    "VERIFY_WORM_PROTECTION",
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-3xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-300 text-xs font-semibold ring-1 ring-white/15">
              <Lock className="h-3.5 w-3.5" />
              Tamper-Evident PostgreSQL Audit Trail (Append-Only WORM)
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Live Multi-User Audit Trail &amp; Bukti Imutabilitas
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Merekam secara otomatis setiap aktivitas login, pengisian pra-survei departemen, penetapan skor verifikasi wawancara <strong>{ACTIVE_ORG_PROFILE.governanceUnitCode}</strong>, perubahan Target Direktorat, tindak lanjut <strong>CAPA</strong>, hingga penerbitan <strong>Berita Acara Resmi</strong>. Dilindungi <em>trigger</em> PostgreSQL{" "}
              <code className="text-cyan-300 font-mono">
                trg_audit_log_immutable
              </code>{" "}
              yang menolak perintah <code>UPDATE</code> maupun <code>DELETE</code>.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              disabled={testingWorm}
              onClick={handleTestWormProtection}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold shadow-md transition"
            >
              <ShieldCheck className="h-4 w-4" />
              {testingWorm
                ? "Menguji Trigger PostgreSQL..."
                : "Uji Proteksi Anti-Hapus (WORM)"}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold ring-1 ring-white/20 transition"
            >
              <Download className="h-4 w-4" />
              Ekspor CSV Audit
            </button>
          </div>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-soft">
          <p className="text-xs font-bold uppercase text-slate-400">
            Total Rekaman AuditLog
          </p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{totalCount}</p>
          <p className="text-[11px] text-slate-500 mt-1">
            Tersimpan permanen di PostgreSQL
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-soft">
          <p className="text-xs font-bold uppercase text-slate-400">
            Verifikasi Wawancara {ACTIVE_ORG_PROFILE.governanceUnitCode}
          </p>
          <p className="text-3xl font-bold text-indigo-600 mt-2">
            {stats.verifyCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Perubahan skor Level 2–5 tervalidasi
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-soft">
          <p className="text-xs font-bold uppercase text-slate-400">
            Klaim Survei Unit Kerja
          </p>
          <p className="text-3xl font-bold text-sky-600 mt-2">
            {stats.surveyCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Masukan responden multi-departemen
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-soft">
          <p className="text-xs font-bold uppercase text-slate-400">
            CAPA, Waiver &amp; Berita Acara
          </p>
          <p className="text-3xl font-bold text-emerald-600 mt-2">
            {stats.baAndCapaCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            Trigger WORM Aktif
          </p>
        </div>
      </section>

      {/* Filter & Log Table */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-soft overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Kronologi Aktivitas Pengguna Lintas Unit
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700"
            >
              <option value="ALL">Semua Kode Unit</option>
              {activeSkep.units.map((u) => (
                <option key={u.code} value={u.code}>
                  [{u.code}] {u.shortName}
                </option>
              ))}
              <option value="MAGIC_LINK">[MAGIC_LINK] Responden Link</option>
            </select>

            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700"
            >
              {uniqueActions.map((act) => (
                <option key={act} value={act}>
                  {act === "ALL" ? "Semua Jenis Aksi" : act}
                </option>
              ))}
            </select>

            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari email / ID entitas..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200"
              />
            </div>

            <button
              type="button"
              onClick={fetchAuditLogs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-indigo-600 transition"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Muat Ulang
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500">
                <th className="py-3.5 px-5">Log #</th>
                <th className="py-3.5 px-4">Waktu Kejadian</th>
                <th className="py-3.5 px-4">Unit &amp; Pelaku</th>
                <th className="py-3.5 px-4">Jenis Aksi</th>
                <th className="py-3.5 px-4">Objek / Entitas</th>
                <th className="py-3.5 px-5 text-right">Rincian JSON</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {logs.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-xs text-slate-500"
                  >
                    {loading
                      ? "Memuat jejak audit dari PostgreSQL..."
                      : "Belum ada rekaman jejak audit yang cocok dengan filter."}
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const isExpanded = expandedId === log.id;
                  const badgeCls =
                    ACTION_BADGE_STYLE[log.action] ??
                    "bg-slate-100 text-slate-800";

                  return (
                    <React.Fragment key={log.id}>
                      <tr className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-5 font-mono text-xs font-bold text-slate-500">
                          #{log.id}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString("id-ID", {
                            dateStyle: "medium",
                            timeStyle: "medium",
                          })}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-mono text-[11px] font-extrabold px-2 py-0.5 rounded bg-slate-900 text-cyan-300 mr-1.5">
                            {log.actorUnit}
                          </span>
                          <span className="text-xs font-medium text-slate-800">
                            {log.actorEmail}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-block text-[11px] font-bold px-2.5 py-1 rounded-full ${badgeCls}`}
                          >
                            {log.action}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <span className="font-semibold text-slate-900">
                            {log.entityId}
                          </span>
                          <span className="block text-[11px] text-slate-400">
                            {log.entityType}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId(isExpanded ? null : log.id)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition"
                          >
                            Diff
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-950 text-slate-100">
                          <td colSpan={6} className="p-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 overflow-x-auto">
                                <p className="text-[10px] uppercase font-bold text-amber-400 mb-1.5">
                                  Before State (Sebelum Perubahan)
                                </p>
                                <pre className="text-[11px] text-slate-300">
                                  {JSON.stringify(log.beforeState, null, 2) ||
                                    "null"}
                                </pre>
                              </div>
                              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 overflow-x-auto">
                                <p className="text-[10px] uppercase font-bold text-emerald-400 mb-1.5">
                                  After State (Sesudah Perubahan)
                                </p>
                                <pre className="text-[11px] text-slate-200">
                                  {JSON.stringify(log.afterState, null, 2) ||
                                    "null"}
                                </pre>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
