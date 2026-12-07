"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Clock,
  FileSignature,
  Kanban,
  ListFilter,
  ShieldAlert,
  X,
} from "lucide-react";
import { useGovernanceStore } from "@/context/GovernanceStore";
import { canApproveRiskWaiver, isGovernanceOperator } from "@/lib/auth";
import { resolveCapaOwnerForSkep } from "@/lib/cobit-engine";
import EvidenceUploaderPanel from "@/components/evidence/EvidenceUploaderPanel";
import { CapaItem, CapaStatusType } from "@/types/cobit";

const COLUMNS: Array<{
  status: CapaStatusType;
  title: string;
  accent: string;
}> = [
  { status: "OPEN", title: "Open (Temuan Baru)", accent: "border-rose-400" },
  {
    status: "IN_PROGRESS",
    title: "In Progress (Penyusunan SOP)",
    accent: "border-amber-400",
  },
  {
    status: "EVIDENCE_UPLOADED",
    title: "Menunggu Verifikasi Governance",
    accent: "border-sky-400",
  },
  {
    status: "RISK_WAIVED",
    title: "Risk Waived (EDM03 Exception)",
    accent: "border-purple-400",
  },
  {
    status: "VERIFIED_CLOSED",
    title: "Verified Closed",
    accent: "border-emerald-400",
  },
];

export default function CapaTrackerPage() {
  const { currentUser, capaList, activeSkep, updateCapaStatus, pushToast } = useGovernanceStore();
  const canVerifyClose = isGovernanceOperator(currentUser?.role);
  const canWaive = canApproveRiskWaiver(currentUser?.role);
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [waiverModalItem, setWaiverModalItem] = useState<CapaItem | null>(null);
  const [uploadCapaItem, setUploadCapaItem] = useState<CapaItem | null>(null);
  const [waiverReason, setWaiverReason] = useState("");
  const [waiverApprover, setWaiverApprover] = useState(
    "Direktur Digital Business"
  );
  const [useCaSign, setUseCaSign] = useState(true);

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
        ? `Ditandatangani secara kriptografis via Certificate Authority Dept oleh ${waiverApprover}.`
        : `Disetujui oleh ${waiverApprover}.`,
      "warning"
    );
    setWaiverModalItem(null);
    setWaiverReason("");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Remediasi &amp; Akuntabilitas Risiko (EDM03 / APO12 / MEA01)
          </span>
          <h1 className="text-2xl font-bold text-slate-900 mt-0.5">
            CAPA Remediation &amp; Digital Risk Waiver Board
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Pantau progres perbaikan SOP tiap departemen atau terbitkan pengecualian risiko berbatas waktu
          </p>
        </div>

        <div className="inline-flex bg-white border border-slate-200 p-1 rounded-xl shadow-sm self-start">
          <button
            type="button"
            onClick={() => setViewMode("kanban")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              viewMode === "kanban"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Kanban className="h-3.5 w-3.5" />
            Kanban
          </button>
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              viewMode === "table"
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ListFilter className="h-3.5 w-3.5" />
            Tabel Eksekutif
          </button>
        </div>
      </div>

      {viewMode === "kanban" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 items-start">
          {COLUMNS.map((col) => {
            const items = capaList.filter((c) => c.status === col.status);
            return (
              <div
                key={col.status}
                className={`bg-slate-100/80 rounded-2xl p-3.5 border-t-4 ${col.accent} space-y-3`}
              >
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-bold text-slate-800">
                    {col.title}
                  </h2>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white text-slate-700 shadow-sm">
                    {items.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-sm space-y-2.5"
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

                      {(() => {
                        const dyn = resolveCapaOwnerForSkep(item, activeSkep.units);
                        return (
                          <div>
                            <p className="text-xs font-bold text-slate-900 leading-snug">
                              {dyn.resolvedUnitName}
                            </p>
                            {dyn.wasRemapped && (
                              <span className="inline-block mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-800">
                                Auto-Rerouted via {item.functionalScopeId}
                              </span>
                            )}
                          </div>
                        );
                      })()}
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
                              Signed via Internal CA Dept
                            </span>
                          )}
                        </div>
                      )}

                      <div className="pt-1 flex items-center justify-between text-[11px] text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {item.dueDate}
                        </span>
                      </div>

                      {/* Quick Stage Transitions */}
                      <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                        {item.status === "OPEN" && (
                          <button
                            type="button"
                            onClick={() =>
                              updateCapaStatus(item.id, "IN_PROGRESS")
                            }
                            className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                          >
                            Mulai Kerjakan &rarr;
                          </button>
                        )}
                        {(item.status === "IN_PROGRESS" ||
                          item.status === "EVIDENCE_UPLOADED") && (
                          <button
                            type="button"
                            onClick={() => setUploadCapaItem(item)}
                            className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100"
                          >
                            {item.status === "EVIDENCE_UPLOADED"
                              ? "Lihat / Tambah Berkas S3"
                              : "Upload Bukti S3 (PDF/Img) →"}
                          </button>
                        )}
                        {item.status === "EVIDENCE_UPLOADED" && canVerifyClose && (
                          <button
                            type="button"
                            onClick={() => {
                              updateCapaStatus(item.id, "VERIFIED_CLOSED");
                              pushToast(
                                `${item.id} Ditutup (Verified Closed)`,
                                "Bukti perbaikan SOP telah diverifikasi dan ditutup oleh Governance & Policy Department.",
                                "success"
                              );
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Verifikasi Selesai
                          </button>
                        )}
                        {item.status !== "VERIFIED_CLOSED" &&
                          item.status !== "RISK_WAIVED" && canWaive && (
                            <button
                              type="button"
                              onClick={() => setWaiverModalItem(item)}
                              className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100"
                            >
                              Risk Waiver
                            </button>
                          )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-soft overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-semibold text-slate-500">
                <th className="p-4">ID Tiket</th>
                <th className="p-4">Objektif</th>
                <th className="p-4">Departemen PIC</th>
                <th className="p-4">Temuan &amp; Rekomendasi</th>
                <th className="p-4">Target</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {capaList.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="p-4 font-mono text-xs font-bold">{item.id}</td>
                  <td className="p-4 font-bold text-indigo-700 text-xs">
                    {item.objectiveId}
                  </td>
                  <td className="p-4 text-xs font-semibold text-slate-800">
                    {resolveCapaOwnerForSkep(item, activeSkep.units).resolvedUnitName}
                  </td>
                  <td className="p-4 text-xs max-w-md">
                    <p className="font-semibold text-slate-900">{item.finding}</p>
                    <p className="text-slate-500 mt-1">{item.recommendation}</p>
                  </td>
                  <td className="p-4 text-xs text-slate-600">{item.dueDate}</td>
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

      {/* Physical Evidence Upload Modal for CAPA */}
      {uploadCapaItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                  {uploadCapaItem.id} • {uploadCapaItem.objectiveId}
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-1.5">
                  Upload Berkas Bukti Perbaikan SOP ke MinIO S3
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mengunggah dokumen PDF/Gambar akan otomatis menyegel hash SHA-256 dan memindahkan status tiket ke Menunggu Verifikasi Governance.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUploadCapaItem(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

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
          </div>
        </div>
      )}

      {/* Digital Risk Waiver Modal */}
      {waiverModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Pengajuan Digital Risk Waiver (EDM03 / APO12)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Tiket {waiverModalItem.id} • {waiverModalItem.unitName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWaiverModalItem(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitWaiver} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pejabat Penandatangan Risiko (Risk Owner Sign-off)
                </label>
                <select
                  value={waiverApprover}
                  onChange={(e) => setWaiverApprover(e.target.value)}
                  className="w-full p-2.5 text-xs rounded-xl border border-slate-200 bg-white font-medium"
                >
                  <option value="Direktur Digital Business">
                    Direktur Digital Business (Risiko Tinggi / Kritikal)
                  </option>
                  <option value="VP Digital Product & Operation Division">
                    VP Digital Product &amp; Operation Division
                  </option>
                  <option value="VP Digital Commercial Division">
                    VP Digital Commercial Division
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Justifikasi Bisnis &amp; Kontrol Kompensasi (Maks. Berlaku 30 Hari)
                </label>
                <textarea
                  rows={3}
                  required
                  value={waiverReason}
                  onChange={(e) => setWaiverReason(e.target.value)}
                  placeholder="Jelaskan alasan urgensi bisnis dan mitigasi sementara yang dipasang..."
                  className="w-full p-3 text-xs rounded-xl border border-slate-200"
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
                  <strong>Bubuhkan Tanda Tangan Elektronik (Certificate Authority Dept):</strong>{" "}
                  Gunakan sertifikat digital internal untuk kekuatan <em>non-repudiation</em> penuh di Dashboard Direksi.
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWaiverModalItem(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-sm"
                >
                  Sahkan Risk Waiver (30 Hari)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
