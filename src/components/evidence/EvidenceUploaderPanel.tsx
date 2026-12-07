"use client";

import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileImage,
  FileText,
  Fingerprint,
  HardDrive,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
  X,
} from "lucide-react";
import { useGovernanceStore } from "@/context/GovernanceStore";
import { isGovernanceOperator } from "@/lib/auth";

export interface VaultEvidenceItem {
  id: string;
  unitCode: string;
  objectiveId: string;
  activityId: string | null;
  capaId: string | null;
  evalLevel: number;
  evidenceCategory: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  sha256Hash: string;
  storageDriver: string;
  bucketName: string;
  objectKey: string;
  notes: string | null;
  uploadedByEmail: string;
  uploadedByUnit: string;
  verifiedByGpo: boolean;
  verifiedByEmail: string | null;
  verifiedAt: string | null;
  createdAt: string;
}

interface EvidenceUploaderPanelProps {
  unitCode: string;
  objectiveId: string;
  activityId?: string;
  capaId?: string;
  evalLevel?: number;
  evidenceCategory?: "SURVEY_CLAIM" | "INTERVIEW_VERIFIED" | "CAPA_REMEDIATION";
  magicToken?: string;
  compact?: boolean;
  onUploaded?: (item: VaultEvidenceItem) => void;
}

async function computeBrowserSha256Hex(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await window.crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function EvidenceUploaderPanel({
  unitCode,
  objectiveId,
  activityId,
  capaId,
  evalLevel = 2,
  evidenceCategory,
  magicToken,
  compact = false,
  onUploaded,
}: EvidenceUploaderPanelProps) {
  const { currentUser, refreshFromServer, pushToast } = useGovernanceStore();
  const isGpo = isGovernanceOperator(currentUser?.role);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [items, setItems] = useState<VaultEvidenceItem[]>([]);
  const [loadingList, setLoadingList] = useState<boolean>(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [clientHashPreview, setClientHashPreview] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [uploading, setUploading] = useState<boolean>(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<VaultEvidenceItem | null>(null);
  const [dragOver, setDragOver] = useState<boolean>(false);

  const fetchItems = useCallback(async () => {
    setLoadingList(true);
    try {
      const params = new URLSearchParams();
      if (capaId) {
        params.set("capaId", capaId);
      } else if (activityId) {
        params.set("activityId", activityId);
      } else {
        params.set("unit", unitCode);
        params.set("objectiveId", objectiveId);
      }
      const res = await fetch(`/api/evidence?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setItems(Array.isArray(data.items) ? data.items : []);
      }
    } catch {
      // ignore offline
    } finally {
      setLoadingList(false);
    }
  }, [unitCode, objectiveId, activityId, capaId]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleFileChosen = async (file: File | null) => {
    setSelectedFile(file);
    setClientHashPreview("");
    if (!file) return;
    try {
      const hash = await computeBrowserSha256Hex(file);
      setClientHashPreview(hash);
    } catch {
      setClientHashPreview("");
    }
  };

  const handleUploadSubmit = async () => {
    if (!selectedFile) return;
    setUploading(true);

    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      fd.append("unitCode", unitCode);
      fd.append("objectiveId", objectiveId);
      if (activityId) fd.append("activityId", activityId);
      if (capaId) fd.append("capaId", capaId);
      fd.append("evalLevel", String(evalLevel));
      if (evidenceCategory) fd.append("evidenceCategory", evidenceCategory);
      if (notes.trim()) fd.append("notes", notes.trim());
      if (clientHashPreview) fd.append("clientSha256", clientHashPreview);
      if (magicToken) fd.append("magicToken", magicToken);

      const res = await fetch("/api/evidence", {
        method: "POST",
        body: fd,
      });

      const data = await res.json();
      if (!res.ok) {
        pushToast(
          "Gagal Mengunggah Bukti",
          data.message || "Periksa format PDF/Gambar (maks. 15 MB).",
          "warning"
        );
        return;
      }

      const savedItem = data.item as VaultEvidenceItem;
      setSelectedFile(null);
      setClientHashPreview("");
      setNotes("");
      if (fileInputRef.current) fileInputRef.current.value = "";

      await fetchItems();
      await refreshFromServer(true);
      onUploaded?.(savedItem);

      pushToast(
        `Bukti Tersimpan di ${
          savedItem.storageDriver === "MINIO_S3"
            ? "MinIO S3 Vault"
            : "Local Vault"
        }`,
        `SHA-256 cocok 100%: ${savedItem.sha256Hash.slice(0, 16)}...`,
        "success"
      );
    } catch {
      pushToast(
        "Gangguan Jaringan Upload",
        "Tidak dapat menghubungi endpoint /api/evidence.",
        "warning"
      );
    } finally {
      setUploading(false);
    }
  };

  const handleVerifyIntegrity = async (
    item: VaultEvidenceItem,
    markApproved = false
  ) => {
    setVerifyingId(item.id);
    try {
      const res = await fetch(`/api/evidence/${item.id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markApproved }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(
          "Verifikasi Gagal",
          data.message || "Periksa hak akses atau koneksi MinIO S3.",
          "warning"
        );
        return;
      }

      await fetchItems();
      if (data.intact) {
        pushToast(
          markApproved
            ? `Bukti Disahkan ${ACTIVE_ORG_PROFILE.governanceUnitCode} & SHA-256 Valid!`
            : `Keaslian SHA-256 Terbukti Utuh (Tamper-Free)!`,
          `Hash objek di ${item.bucketName} identik: ${data.recomputedSha256.slice(
            0,
            20
          )}...`,
          "success"
        );
      } else {
        pushToast(
          "PERINGATAN: KETIDAKCOCOKAN HASH SHA-256!",
          "Berkas di storage berbeda dari sidik jari asli saat diunggah.",
          "warning"
        );
      }
    } catch {
      pushToast("Gagal menghubungi verifikator S3", undefined, "warning");
    } finally {
      setVerifyingId(null);
    }
  };

  const copyHash = (hash: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(hash);
    }
    pushToast(
      "Hash SHA-256 Tersalin",
      hash,
      "info"
    );
  };

  return (
    <div className="space-y-3">
      {/* Dropzone & Upload Picker */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const dropped = e.dataTransfer.files?.[0] ?? null;
          if (dropped) void handleFileChosen(dropped);
        }}
        className={`rounded-xl border-2 border-dashed p-3.5 transition ${
          dragOver
            ? "border-indigo-500 bg-indigo-50/70"
            : "border-slate-300 bg-white hover:border-indigo-400"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <UploadCloud className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-slate-900">
                Upload Bukti Fisik (PDF / PNG / JPG / DOCX / XLSX &rarr; MinIO S3)
              </p>
              <p className="text-[11px] text-slate-500">
                Maks. 15 MB • Otomatis disegel dengan sidik jari kriptografis{" "}
                <code className="font-mono font-bold text-indigo-700">
                  SHA-256
                </code>{" "}
                ({unitCode} • {objectiveId}
                {capaId ? ` • ${capaId}` : ` • Lvl ${evalLevel}`})
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,image/png,image/jpeg,image/webp,.docx,.xlsx"
              onChange={(e) =>
                void handleFileChosen(e.target.files?.[0] ?? null)
              }
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold transition"
            >
              Pilih Berkas...
            </button>
          </div>
        </div>

        {/* Selected File Staging & Live Client-Side SHA-256 Preview */}
        {selectedFile && (
          <div className="mt-3 pt-3 border-t border-slate-200 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-900 truncate">
                {selectedFile.name} ({formatBytes(selectedFile.size)})
              </span>
              <button
                type="button"
                onClick={() => void handleFileChosen(null)}
                className="text-rose-600 hover:underline text-[11px] font-semibold"
              >
                Batal Pilih
              </button>
            </div>

            {clientHashPreview && (
              <div className="p-2 rounded-lg bg-slate-900 text-cyan-300 font-mono text-[10px] flex items-center gap-2 overflow-x-auto">
                <Fingerprint className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  Pre-Upload SHA-256: {clientHashPreview}
                </span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Keterangan singkat dokumen bukti (mis: SOP Change Mgmt v2 / Screenshot UAT)..."
                className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={handleUploadSubmit}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold shrink-0 transition"
              >
                {uploading ? "Mengunggah ke S3..." : "Upload & Segel SHA-256"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Uploaded Evidence Files List */}
      {loadingList ? (
        <p className="text-[11px] text-slate-400 italic">
          Memuat daftar berkas bukti dari Evidence Vault...
        </p>
      ) : items.length > 0 ? (
        <div className="space-y-2">
          {items.slice(0, compact ? 4 : items.length).map((ev) => {
            const isPdf = ev.mimeType === "application/pdf";
            const isImage = ev.mimeType.startsWith("image/");

            return (
              <div
                key={ev.id}
                className="p-3 rounded-xl border border-slate-200 bg-white flex flex-col gap-2 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    {isImage ? (
                      <FileImage className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
                    ) : (
                      <FileText className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {ev.originalName}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                        <span>{formatBytes(ev.sizeBytes)}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-700">
                          <HardDrive className="h-3 w-3 text-indigo-600" />
                          {ev.storageDriver === "MINIO_S3"
                            ? `MinIO S3 (${ev.bucketName})`
                            : "Local Vault"}
                        </span>
                        <span>•</span>
                        <span>Oleh: {ev.uploadedByUnit}</span>
                      </div>
                      {ev.notes && (
                        <p className="text-[11px] text-slate-600 mt-1">
                          {ev.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {ev.verifiedByGpo ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20">
                        <CheckCircle2 className="h-3 w-3" />
                        Sah {ACTIVE_ORG_PROFILE.governanceUnitCode}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800">
                        <ShieldAlert className="h-3 w-3" />
                        Belum Disahkan {ACTIVE_ORG_PROFILE.governanceUnitCode}
                      </span>
                    )}
                  </div>
                </div>

                {/* SHA-256 Bar + Actions */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => copyHash(ev.sha256Hash)}
                    title="Klik untuk menyalin Hash SHA-256 utuh"
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-mono text-slate-700 transition"
                  >
                    <Fingerprint className="h-3 w-3 text-indigo-600" />
                    <span>SHA-256: {ev.sha256Hash.slice(0, 20)}...</span>
                    <Copy className="h-2.5 w-2.5 text-slate-400" />
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(isPdf || isImage) && (
                      <button
                        type="button"
                        onClick={() => setPreviewItem(ev)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold transition"
                      >
                        <Eye className="h-3 w-3" />
                        Lihat
                      </button>
                    )}

                    <a
                      href={`/api/evidence/${ev.id}/download?download=1`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition"
                    >
                      <Download className="h-3 w-3" />
                      Unduh
                    </a>

                    <button
                      type="button"
                      disabled={verifyingId === ev.id}
                      onClick={() => void handleVerifyIntegrity(ev, false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-cyan-300 text-[11px] font-bold transition"
                    >
                      <RefreshCw
                        className={`h-3 w-3 ${
                          verifyingId === ev.id ? "animate-spin" : ""
                        }`}
                      />
                      Uji SHA-256
                    </button>

                    {isGpo && !ev.verifiedByGpo && (
                      <button
                        type="button"
                        disabled={verifyingId === ev.id}
                        onClick={() => void handleVerifyIntegrity(ev, true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition"
                      >
                        <ShieldCheck className="h-3 w-3" />
                        Sahkan {ACTIVE_ORG_PROFILE.governanceUnitCode}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* Inline PDF / Image Lightbox Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">
                  {previewItem.originalName} [{previewItem.unitCode} •{" "}
                  {previewItem.objectiveId}]
                </p>
                <p className="text-[10px] font-mono text-cyan-300 truncate">
                  SHA-256: {previewItem.sha256Hash}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 bg-slate-100 p-4 overflow-auto flex items-center justify-center min-h-[480px]">
              {previewItem.mimeType === "application/pdf" ? (
                <iframe
                  src={`/api/evidence/${previewItem.id}/download`}
                  title={previewItem.originalName}
                  className="w-full h-[70vh] rounded-lg border border-slate-300 bg-white"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/evidence/${previewItem.id}/download`}
                  alt={previewItem.originalName}
                  className="max-h-[70vh] max-w-full object-contain rounded-lg shadow"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
