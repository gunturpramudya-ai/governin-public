"use client";

import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileSignature,
  Kanban,
  ListFilter,
  Search,
  ShieldAlert,
} from "lucide-react";
import { useGovernanceStore } from "@/context/GovernanceStore";
import { canApproveRiskWaiver, isGovernanceOperator } from "@/lib/auth";
import { resolveCapaOwnerForSkep } from "@/lib/cobit-engine";
import { evaluateCapaDueStatus } from "@/lib/ux-helpers";
import EvidenceUploaderPanel from "@/components/evidence/EvidenceUploaderPanel";
import PageHeader from "@/components/ui/PageHeader";
import ModalDialog from "@/components/ui/ModalDialog";
import { EmptyState } from "@/components/ui/FeedbackStates";
import { CapaItem, CapaStatusType } from "@/types/cobit";

const COLUMNS: Array<{
  status: CapaStatusType;
  title: string;
  accent: string;
}> = [
  { status: "OPEN", title: "Open (Temuan Baru)", accent: "border-rose-500" },
  {
    status: "IN_PROGRESS",
    title: "In Progress (Perbaikan)",
    accent: "border-amber-500",
  },
  {
    status: "EVIDENCE_UPLOADED",
    title: "Menunggu Verifikasi",
    accent: "border-sky-500",
  },
  {
    status: "RISK_WAIVED",
    title: "Risk Waived (EDM03)",
    accent: "border-purple-500",
  },
  {
    status: "VERIFIED_CLOSED",
    title: "Verified Closed",
    accent: "border-emerald-500",
  },
];

export default function CapaTrackerPage() {
  const { currentUser, capaList, activeSkep, updateCapaStatus, pushToast } =
    useGovernanceStore();
  const canVerifyClose = isGovernanceOperator(currentUser?.role);
  const canWaive = canApproveRiskWaiver(currentUser?.role);

  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string>("ALL");
  const [onlyOverdue, setOnlyOverdue] = useState<boolean>(false);

  const [waiverModalItem, setWaiverModalItem] = useState<CapaItem | null>(null);
  const [uploadCapaItem, setUploadCapaItem] = useState<CapaItem | null>(null);
  const [waiverReason, setWaiverReason] = useState("");
  const [waiverApprover, setWaiverApprover] = useState(
    ACTIVE_ORG_PROFILE.directorateName
  );
  const [useCaSign, setUseCaSign] = useState(true);

  const enrichedCapas = useMemo(() => {
    return capaList.map((item) => {
      const owner = resolveCapaOwnerForSkep(item, activeSkep.units);
      const due = evaluateCapaDueStatus(item.dueDate, item.status);
      return { item, owner, due };
    });
  }, [capaList, activeSkep.units]);

  const overdueTotal = useMemo(
    () => enrichedCapas.filter((e) => e.due.urgency === "OVERDUE").length,
    [enrichedCapas]
  );

  const filteredCapas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedCapas.filter(({ item, owner, due }) => {
      if (severityFilter !== "ALL" && item.severity !== severityFilter) {
        return false;
      }
      if (onlyOverdue && due.urgency !== "OVERDUE") {
        return false;
      }
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.objectiveId.toLowerCase().includes(q) ||
        owner.resolvedUnitName.toLowerCase().includes(q) ||
        owner.resolvedUnitCode.toLowerCase().includes(q) ||
        item.finding.toLowerCase().includes(q)
      );
    });
  }, [enrichedCapas, searchQuery, severityFilter, onlyOverdue]);

  const handleSubmitWaiver = (e: React.FormEvent) => {
    e.preventDefault();
    if (!waiverModalItem) return;

    updateCapaStatus(waiverModalItem.id, "RISK_WAIVED", {
      waiverReason:
        waiverReason.trim() ||
        "Pengecualian rilis bisnis mendesak dengan kompensasi monitoring ketat selama 30 hari.",
      waiverApprovedBy: waiverApprover,
      caDigitalSigned: useCaSign,
    });

    pushToast(
      `Digital Risk Waiver Disahkan (${waiverModalItem.id})`,
      useCaSign
        ? `Ditandatangani secara kriptografis via ${ACTIVE_ORG_PROFILE.pkiSealAuthorityLabel} oleh ${waiverApprover}.`
        : `Disetujui oleh ${waiverApprover}.`,
      "warning"
    );
    setWaiverModalItem(null);
    setWaiverReason("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Remediasi & Akuntabilitas Risiko • EDM03 / APO12"
        icon={ShieldAlert}
        title="Papan Tindak Lanjut CAPA & Digital Risk Waiver"
        description="Pantau progres perbaikan SOP tiap unit kerja, evaluasi tenggat waktu, atau terbitkan pengecualian risiko berbatas waktu (30 hari)."
        actions={
          <div className="inline-flex bg-slate-100 border border-slate-200 p-1 rounded-xl">
            <button
              type="button"
              aria-pressed={viewMode === "kanban"}
              onClick={() => setViewMode("kanban")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                viewMode === "kanban"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Kanban className="h-3.5 w-3.5" aria-hidden="true" />
              Kanban
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "table"}
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                viewMode === "table"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ListFilter className="h-3.5 w-3.5" aria-hidden="true" />
              Tabel Eksekutif
            </button>
          </div>
        }
      />

      {/* Filter & Urgency Bar */}
      <div className="gov-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Cari tiket CAPA"
              placeholder="Cari tiket, unit, atau objektif..."
              className="gov-input pl-8 py-1.5"
            />
          </div>

          <select
            aria-label="Filter tingkat keparahan"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="gov-select py-1.5"
          >
            <option value="ALL">Semua Keparahan</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
          </select>

          <button
            type="button"
            aria-pressed={onlyOverdue}
            onClick={() => setOnlyOverdue((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-xl text-xs font-bold border transition ${
              onlyOverdue
                ? "bg-rose-600 text-white border-rose-600"
                : "bg-white text-slate-700 border-slate-300 hover:bg-rose-50 hover:text-rose-700"
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Melewati Tenggat ({overdueTotal})
          </button>
        </div>

        <span className="text-xs text-slate-500">
          Menampilkan <strong>{filteredCapas.length}</strong> dari{" "}
          {capaList.length} tiket CAPA
        </span>
      </div>

      {filteredCapas.length === 0 ? (
        <div className="gov-card">
          <EmptyState
            icon={ShieldAlert}
            title="Tidak Ada Tiket CAPA yang Cocok"
            description="Ubah kata kunci pencarian atau atur ulang filter tingkat keparahan dan tenggat waktu."
            actionLabel="Reset Filter"
            onAction={() => {
              setSearchQuery("");
              setSeverityFilter("ALL");
              setOnlyOverdue(false);
            }}
          />
        </div>
      ) : viewMode === "kanban" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
          {COLUMNS.map((col) => {
            const colItems = filteredCapas.filter(
              (c) => c.item.status === col.status
            );
            return (
              <div
                key={col.status}
                className={`bg-slate-100/90 rounded-2xl p-3.5 border-t-4 ${col.accent} space-y-3`}
              >
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-bold text-slate-800">
                    {col.title}
                  </h2>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white text-slate-700 shadow-xs">
                    {colItems.length}
                  </span>
                </div>

                {colItems.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-slate-300 text-center text-[11px] text-slate-400">
                    Tidak ada tiket pada tahap ini
                  </div>
                ) : (
                  <div className="space-y-3">
                    {colItems.map(({ item, owner, due }) => (
                      <div
                        key={item.id}
                        className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-xs space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {item.id}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              item.severity === "CRITICAL"
                                ? "bg-rose-50 text-rose-700"
                                : item.severity === "HIGH"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-sky-50 text-sky-700"
                            }`}
                          >
                            {item.objectiveId} • {item.severity}
                          </span>
                        </div>

                        <div>
                          <p className="text-xs font-bold text-slate-900 leading-snug">
                            [{owner.resolvedUnitCode}] {owner.resolvedUnitName}
                          </p>
                          {owner.wasRemapped && (
                            <span className="inline-block mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-800">
                              Auto-Rerouted via {item.functionalScopeId}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-600 leading-relaxed">
                          {item.finding}
                        </p>

                        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-[11px] text-slate-700">
                          <strong>Tindak Lanjut:</strong> {item.recommendation}
                        </div>

                        {item.status === "RISK_WAIVED" && (
                          <div className="p-2.5 rounded-lg bg-purple-50 border border-purple-200 text-[11px] text-purple-900 space-y-1">
                            <p className="font-bold flex items-center gap-1">
                              <FileSignature className="h-3.5 w-3.5" />
                              Disetujui: {item.waiverApprovedBy}
                            </p>
                            <p>{item.waiverReason}</p>
                            {item.caDigitalSigned && (
                              <span className="inline-block text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                Signed via {ACTIVE_ORG_PROFILE.pkiSealAuthorityLabel}
                              </span>
                            )}
                          </div>
                        )}

                        <div className="pt-1 flex items-center justify-between text-[11px]">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${due.badgeClass}`}
                          >
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {due.label}
                          </span>
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                          {item.status === "OPEN" && (
                            <button
                              type="button"
                              onClick={() =>
                                updateCapaStatus(item.id, "IN_PROGRESS")
                              }
                              className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                            >
                              Mulai Kerjakan &rarr;
                            </button>
                          )}
                          {(item.status === "IN_PROGRESS" ||
                            item.status === "EVIDENCE_UPLOADED") && (
                            <button
                              type="button"
                              onClick={() => setUploadCapaItem(item)}
                              className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100"
                            >
                              {item.status === "EVIDENCE_UPLOADED"
                                ? "Lihat / Tambah Bukti S3"
                                : "Unggah Bukti S3 →"}
                            </button>
                          )}
                          {item.status === "EVIDENCE_UPLOADED" &&
                            canVerifyClose && (
                              <button
                                type="button"
                                onClick={() => {
                                  updateCapaStatus(item.id, "VERIFIED_CLOSED");
                                  pushToast(
                                    `${item.id} Ditutup (Verified Closed)`,
                                    `Bukti perbaikan SOP telah diverifikasi oleh ${ACTIVE_ORG_PROFILE.governanceUnitName}.`,
                                    "success"
                                  );
                                }}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                              >
                                <CheckCircle2 className="h-3 w-3" /> Verifikasi
                                Selesai
                              </button>
                            )}
                          {item.status !== "VERIFIED_CLOSED" &&
                            item.status !== "RISK_WAIVED" &&
                            canWaive && (
                              <button
                                type="button"
                                onClick={() => setWaiverModalItem(item)}
                                className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100"
                              >
                                Risk Waiver
                              </button>
                            )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="gov-card overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-semibold text-slate-500">
                <th className="p-4">ID Tiket</th>
                <th className="p-4">Objektif</th>
                <th className="p-4">Unit PIC</th>
                <th className="p-4">Temuan &amp; Rekomendasi</th>
                <th className="p-4">Tenggat</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {filteredCapas.map(({ item, owner, due }) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="p-4 font-mono text-xs font-bold">{item.id}</td>
                  <td className="p-4 font-bold text-indigo-700 text-xs">
                    {item.objectiveId}
                  </td>
                  <td className="p-4 text-xs font-semibold text-slate-800">
                    [{owner.resolvedUnitCode}] {owner.resolvedUnitName}
                  </td>
                  <td className="p-4 text-xs max-w-md">
                    <p className="font-semibold text-slate-900">
                      {item.finding}
                    </p>
                    <p className="text-slate-500 mt-1">{item.recommendation}</p>
                  </td>
                  <td className="p-4 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md ${due.badgeClass}`}
                    >
                      {due.label}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-800">
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Accessible Physical Evidence Upload Modal */}
      <ModalDialog
        open={Boolean(uploadCapaItem)}
        onClose={() => setUploadCapaItem(null)}
        title={
          uploadCapaItem
            ? `Unggah Bukti Perbaikan SOP (${uploadCapaItem.id} • ${uploadCapaItem.objectiveId})`
            : "Unggah Bukti"
        }
        subtitle="Mengunggah dokumen PDF/Gambar akan otomatis menyegel hash SHA-256 dan memperbarui status tiket."
        maxWidthClass="max-w-xl"
      >
        {uploadCapaItem && (
          <EvidenceUploaderPanel
            unitCode={
              resolveCapaOwnerForSkep(uploadCapaItem, activeSkep.units)
                .resolvedUnitCode
            }
            objectiveId={uploadCapaItem.objectiveId}
            activityId={uploadCapaItem.activityId}
            capaId={uploadCapaItem.id}
            evidenceCategory="CAPA_REMEDIATION"
            onUploaded={() => {
              updateCapaStatus(uploadCapaItem.id, "EVIDENCE_UPLOADED");
            }}
          />
        )}
      </ModalDialog>

      {/* Accessible Digital Risk Waiver Modal */}
      <ModalDialog
        open={Boolean(waiverModalItem)}
        onClose={() => setWaiverModalItem(null)}
        title="Pengajuan Digital Risk Waiver (EDM03 / APO12)"
        subtitle={
          waiverModalItem
            ? `Tiket ${waiverModalItem.id} • ${waiverModalItem.unitName}`
            : undefined
        }
        maxWidthClass="max-w-lg"
      >
        {waiverModalItem && (
          <form onSubmit={handleSubmitWaiver} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Pejabat Penandatangan Risiko (Risk Owner Sign-off)
              </label>
              <select
                value={waiverApprover}
                onChange={(e) => setWaiverApprover(e.target.value)}
                className="gov-select w-full"
              >
                <option value={ACTIVE_ORG_PROFILE.directorateName}>
                  Pimpinan {ACTIVE_ORG_PROFILE.directorateName} (Risiko Tinggi /
                  Kritikal)
                </option>
                {activeSkep.units
                  .filter((u) => u.unitType === "DIVISION")
                  .map((div) => (
                    <option key={div.code} value={`Kepala ${div.name}`}>
                      Kepala {div.name} ({div.code})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Justifikasi Bisnis &amp; Kontrol Kompensasi (Maks. 30 Hari)
              </label>
              <textarea
                rows={3}
                required
                value={waiverReason}
                onChange={(e) => setWaiverReason(e.target.value)}
                placeholder="Jelaskan alasan urgensi bisnis dan mitigasi sementara yang dipasang..."
                className="gov-input"
              />
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 cursor-pointer">
              <input
                type="checkbox"
                checked={useCaSign}
                onChange={(e) => setUseCaSign(e.target.checked)}
                className="mt-0.5 accent-indigo-600"
              />
              <span className="text-xs text-indigo-950 leading-relaxed">
                <strong>
                  Bubuhkan Tanda Tangan Elektronik (
                  {ACTIVE_ORG_PROFILE.pkiSealAuthorityLabel}):
                </strong>{" "}
                Gunakan sertifikat digital internal untuk kekuatan{" "}
                <em>non-repudiation</em> penuh.
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setWaiverModalItem(null)}
                className="gov-btn-secondary"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[38px] rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-xs"
              >
                Sahkan Risk Waiver (30 Hari)
              </button>
            </div>
          </form>
        )}
      </ModalDialog>
    </div>
  );
}
