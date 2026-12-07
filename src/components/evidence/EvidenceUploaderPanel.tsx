"use client";

import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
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
} from "lucide-react";
import { useGovernanceStore } from "@/context/GovernanceStore";
import { isGovernanceOperator } from "@/lib/auth";
import ModalDialog from "@/components/ui/ModalDialog";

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

const MAX_CLIENT_FILE_BYTES = 15 * 1024 * 1024;
const ALLOWED_CLIENT_MIMES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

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
  const [fileError, setFileError] = useState<string | null>(null);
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
    setFileError(null);
    setClientHashPreview("");

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (file.size <= 0) {
      setSelectedFile(null);
      setFileError("Berkas yang dipilih kosong (0 byte).");
      return;
    }

    if (file.size > MAX_CLIENT_FILE_BYTES) {
      setSelectedFile(null);
      setFileError(
        `Ukuran berkas (${formatBytes(file.size)}) melebihi batas maksimum 15 MB.`
      );
      return;
    }

    if (file.type && !ALLOWED_CLIENT_MIMES.has(file.type)) {
      setSelectedFile(null);
      setFileError(
        "Format berkas tidak didukung. Gunakan PDF, PNG, JPG, WEBP, DOCX, atau XLSX."
      );
      return;
    }

    setSelectedFile(file);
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
    setFileError(null);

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
        const msg =
          data.message || "Gagal mengunggah berkas. Periksa format & ukuran.";
        setFileError(msg);
        pushToast("Gagal Mengunggah Bukti", msg, "warning");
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
            ? "S3 Evidence Vault"
            : "Local Vault"
        }`,
        `SHA-256 tervalidasi: ${savedItem.sha256Hash.slice(0, 16)}...`,
        "success"
      );
    } catch {
      setFileError("Gangguan jaringan saat menghubungi /api/evidence.");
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
          data.message || "Periksa hak akses atau koneksi S3.",
          "warning"
        );
        return;
      }

      await fetchItems();
      if (data.intact) {
        pushToast(
          markApproved
            ? `Bukti Disahkan ${ACTIVE_ORG_PROFILE.governanceUnitCode} & SHA-256 Valid!`
            : "Keaslian SHA-256 Terbukti Utuh (Tamper-Free)!",
          `Hash objek di ${item.bucketName} identik: ${data.recomputedSha256.slice(
            0,
            20
          )}...`,
          "success"
        );
      } else {
        pushToast(
          "Peringatan: Ketidakcocokan Hash SHA-256!",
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
    pushToast("Hash SHA-256 Tersalin", hash, "info");
  };

  return (
    <div className="space-y-3">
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
        className={`rounded-xl border border-dashed p-3.5 transition ${
          dragOver
            ? "border-indigo-600 bg-indigo-50/70"
            : "border-slate-300 bg-slate-50/60 hover:border-indigo-400"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <UploadCloud className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold text-slate-900">
                Lampirkan Bukti Fisik (PDF, PNG, JPG, DOCX, XLSX)
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Maks. 15 MB • Disegel otomatis dengan{" "}
                <code className="font-mono font-semibold text-indigo-700">SHA-256</code>{" "}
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
              aria-label={`Pilih berkas bukti untuk ${objectiveId}`}
              onChange={(e) => void handleFileChosen(e.target.files?.[0] ?? null)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="gov-btn-secondary"
            >
              Pilih Berkas...
            </button>
          </div>
        </div>

        {fileError && (
          <div
            role="alert"
            className="mt-3 p-2.5 rounded-lg bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-800"
          >
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            <span>{fileError}</span>
          </div>
        )}

        {selectedFile && (
          <div className="mt-3 pt-3 border-t border-slate-200 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-900 truncate">
                {selectedFile.name} ({formatBytes(selectedFile.size)})
              </span>
              <button
                type="button"
                onClick={() => {
                  void handleFileChosen(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
                className="text-rose-600 hover:underline text-xs font-semibold"
              >
                Batalkan Pilihan
              </button>
            </div>

            {clientHashPreview && (
              <div className="p-2 rounded-lg bg-slate-900 text-cyan-300 font-mono text-[10px] flex items-center gap-2 overflow-x-auto">
                <Fingerprint className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">SHA-256 Lokal: {clientHashPreview}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                aria-label="Keterangan dokumen bukti"
                placeholder="Keterangan singkat dokumen bukti (opsional)..."
                className="gov-input flex-1"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={handleUploadSubmit}
                className="gov-btn-primary shrink-0"
              >
                {uploading ? "Mengunggah ke S3..." : "Unggah & Segel SHA-256"}
              </button>
            </div>
          </div>
        )}
      </div>

      {loadingList ? (
        <div
          className="h-14 rounded-xl bg-slate-100 animate-pulse motion-reduce:animate-none"
          aria-busy="true"
        />
      ) : items.length > 0 ? (
        <div className="space-y-2">
          {items.slice(0, compact ? 4 : items.length).map((ev) => {
            const isPdf = ev.mimeType === "application/pdf";
            const isImage = ev.mimeType.startsWith("image/");

            return (
              <div
                key={ev.id}
                className="p-3 rounded-xl border border-slate-200 bg-white flex flex-col gap-2"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    {isImage ? (
                      <FileImage className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <FileText className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{ev.originalName}</p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                        <span>{formatBytes(ev.sizeBytes)}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-700">
                          <HardDrive className="h-3 w-3 text-indigo-600" aria-hidden="true" />
                          {ev.storageDriver === "MINIO_S3"
                            ? `S3 (${ev.bucketName})`
                            : "Local Vault"}
                        </span>
                        <span>•</span>
                        <span>Oleh: {ev.uploadedByUnit}</span>
                      </div>
                      {ev.notes && <p className="text-xs text-slate-600 mt-1">{ev.notes}</p>}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {ev.verifiedByGpo ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Sah {ACTIVE_ORG_PROFILE.governanceUnitCode}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800">
                        <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                        Menunggu Review {ACTIVE_ORG_PROFILE.governanceUnitCode}
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => copyHash(ev.sha256Hash)}
                    aria-label={`Salin hash SHA-256 untuk ${ev.originalName}`}
                    title="Klik untuk menyalin Hash SHA-256 lengkap"
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-mono text-slate-700 transition"
                  >
                    <Fingerprint className="h-3 w-3 text-indigo-600" aria-hidden="true" />
                    <span>SHA-256: {ev.sha256Hash.slice(0, 18)}...</span>
                    <Copy className="h-3 w-3 text-slate-500" aria-hidden="true" />
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(isPdf || isImage) && (
                      <button
                        type="button"
                        onClick={() => setPreviewItem(ev)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Pratinjau
                      </button>
                    )}

                    <a
                      href={`/api/evidence/${ev.id}/download?download=1`}
                      aria-label={`Unduh berkas ${ev.originalName}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Unduh
                    </a>

                    <button
                      type="button"
                      disabled={verifyingId === ev.id}
                      onClick={() => void handleVerifyIntegrity(ev, false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-cyan-300 text-xs font-bold transition"
                    >
                      <RefreshCw
                        aria-hidden="true"
                        className={`h-3.5 w-3.5 ${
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
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold transition"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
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

      <ModalDialog
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={
          previewItem
            ? `${previewItem.originalName} [${previewItem.unitCode} • ${previewItem.objectiveId}]`
            : "Pratinjau Dokumen Bukti"
        }
        subtitle={previewItem ? `SHA-256: ${previewItem.sha256Hash}` : undefined}
        maxWidthClass="max-w-4xl"
      >
        {previewItem && (
          <div className="bg-slate-100 p-3 rounded-xl flex items-center justify-center min-h-[460px]">
            {previewItem.mimeType === "application/pdf" ? (
              <iframe
                src={`/api/evidence/${previewItem.id}/download`}
                title={previewItem.originalName}
                className="w-full h-[68vh] rounded-lg border border-slate-300 bg-white"
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/evidence/${previewItem.id}/download`}
                alt={previewItem.originalName}
                className="max-h-[68vh] max-w-full object-contain rounded-lg shadow"
              />
            )}
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
