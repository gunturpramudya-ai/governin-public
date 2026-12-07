"use client";

import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";

import React, { useCallback, useEffect, useState } from "react";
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
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { useGovernanceStore } from "@/context/GovernanceStore";
import { isGovernanceOperator } from "@/lib/auth";
import EvidenceUploaderPanel, {
  formatBytes,
  VaultEvidenceItem,
} from "@/components/evidence/EvidenceUploaderPanel";

interface VaultSummary {
  totalFiles: number;
  totalBytes: number;
  minioCount: number;
  verifiedCount: number;
  pdfCount: number;
  imageCount: number;
}

export default function EvidenceVaultPage() {
  const { currentUser, activeSkep, records, pushToast } = useGovernanceStore();
  const isGpo = isGovernanceOperator(currentUser?.role);

  const [items, setItems] = useState<VaultEvidenceItem[]>([]);
  const [summary, setSummary] = useState<VaultSummary>({
    totalFiles: 0,
    totalBytes: 0,
    minioCount: 0,
    verifiedCount: 0,
    pdfCount: 0,
    imageCount: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [batchVerifying, setBatchVerifying] = useState<boolean>(false);

  const [unitFilter, setUnitFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [previewItem, setPreviewItem] = useState<VaultEvidenceItem | null>(null);

  // Quick Upload Target Selector
  const [uploadUnitCode, setUploadUnitCode] = useState<string>(
    currentUser?.unitCode ?? ACTIVE_ORG_PROFILE.sampleOpsUnitCode
  );
  const [uploadObjectiveId, setUploadObjectiveId] = useState<string>("DSS05");

  useEffect(() => {
    if (currentUser?.unitCode) {
      setUploadUnitCode(currentUser.unitCode);
    }
  }, [currentUser?.unitCode]);

  const fetchVault = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (unitFilter !== "ALL") params.set("unit", unitFilter);
      if (categoryFilter !== "ALL") params.set("category", categoryFilter);
      if (searchQuery.trim()) params.set("q", searchQuery.trim());

      const res = await fetch(`/api/evidence?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setItems(Array.isArray(data.items) ? data.items : []);
        if (data.summary) setSummary(data.summary);
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, [unitFilter, categoryFilter, searchQuery]);

  useEffect(() => {
    fetchVault();
  }, [fetchVault]);

  const uniqueObjectives = Array.from(
    new Set(records.map((r) => r.objectiveId))
  );

  const handleVerifySingle = async (
    ev: VaultEvidenceItem,
    markApproved = false
  ) => {
    setVerifyingId(ev.id);
    try {
      const res = await fetch(`/api/evidence/${ev.id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markApproved }),
      });
      const data = await res.json();
      if (res.ok && data.intact) {
        pushToast(
          markApproved
            ? `Disahkan ${ACTIVE_ORG_PROFILE.governanceUnitCode} & Hash SHA-256 Cocok!`
            : `Integritas SHA-256 Utuh (Tamper-Free)`,
          `${ev.originalName} -> ${data.recomputedSha256.slice(0, 24)}...`,
          "success"
        );
        await fetchVault();
      } else {
        pushToast(
          "Peringatan Verifikasi Bukti",
          data.message || "Hash objek tidak cocok atau koneksi gagal.",
          "warning"
        );
      }
    } finally {
      setVerifyingId(null);
    }
  };

  const handleBatchVerifyAll = async () => {
    if (items.length === 0) return;
    setBatchVerifying(true);
    let intactCount = 0;
    let failedCount = 0;

    for (const ev of items.slice(0, 25)) {
      try {
        const res = await fetch(`/api/evidence/${ev.id}/verify`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ markApproved: false }),
        });
        const data = await res.json();
        if (res.ok && data.intact) intactCount += 1;
        else failedCount += 1;
      } catch {
        failedCount += 1;
      }
    }

    setBatchVerifying(false);
    pushToast(
      `Audit Integritas SHA-256 Selesai`,
      `${intactCount} berkas terbukti utuh 100% di MinIO S3${
        failedCount > 0 ? `, ${failedCount} gagal diperiksa.` : "."
      }`,
      failedCount === 0 ? "success" : "warning"
    );
  };

  return (
    <div className="space-y-7">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-3xl space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-cyan-300 text-xs font-semibold ring-1 ring-white/15">
              <HardDrive className="h-3.5 w-3.5" />
              MinIO S3 Object Vault • AWS4-HMAC-SHA256 Signed Storage
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Brankas Bukti Fisik (PDF/Gambar) &amp; Verifikator SHA-256
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Repositori terpusat bukti kepatuhan tata kelola TI {ACTIVE_ORG_PROFILE.orgLegalName} (SOP PDF, tangkapan layar tiket perubahan, laporan uji UAT/Pentest, dan berita acara). Setiap berkas dihitung sidik jari <code>SHA-256</code> di sisi klien &amp; server lalu disimpan ke bucket <code>cobit-evidence-vault</code> di MinIO S3.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              disabled={batchVerifying || items.length === 0}
              onClick={handleBatchVerifyAll}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold shadow-md transition"
            >
              <Fingerprint className="h-4 w-4" />
              {batchVerifying
                ? "Memeriksa Hash Objek S3..."
                : "Audit Massal SHA-256 ke MinIO S3"}
            </button>
          </div>
        </div>
      </div>

      {/* 4 Storage KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-soft">
          <p className="text-xs font-bold uppercase text-slate-400">
            Total Berkas Bukti Fisik
          </p>
          <p className="text-3xl font-bold text-slate-900 mt-2">
            {summary.totalFiles}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {summary.pdfCount} PDF • {summary.imageCount} Gambar •{" "}
            {formatBytes(summary.totalBytes)}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-soft">
          <p className="text-xs font-bold uppercase text-slate-400">
            Objek Tersimpan di MinIO S3
          </p>
          <p className="text-3xl font-bold text-indigo-600 mt-2">
            {summary.minioCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Bucket: <code className="font-mono">cobit-evidence-vault</code>
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-soft">
          <p className="text-xs font-bold uppercase text-slate-400">
            Disahkan oleh {ACTIVE_ORG_PROFILE.governanceUnitCode}
          </p>
          <p className="text-3xl font-bold text-emerald-600 mt-2">
            {summary.verifiedCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Bukti wawancara &amp; remediasi CAPA sah
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-soft">
          <p className="text-xs font-bold uppercase text-slate-400">
            Algoritma Segel Bukti
          </p>
          <p className="text-2xl font-mono font-extrabold text-slate-900 mt-2">
            SHA-256
          </p>
          <p className="text-[11px] text-emerald-700 font-semibold mt-1">
            End-to-End Checksum Verification
          </p>
        </div>
      </section>

      {/* Quick Upload Box */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-soft p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Unggah Berkas Bukti Baru ke MinIO S3
            </h2>
            <p className="text-xs text-slate-500">
              Pilih Kode Unit &amp; Objektif COBIT 2019 tujuan, lalu tarik berkas PDF atau Gambar
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={uploadUnitCode}
              onChange={(e) => setUploadUnitCode(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900"
            >
              {activeSkep.units.map((u) => (
                <option key={u.code} value={u.code}>
                  [{u.code}] {u.shortName}
                </option>
              ))}
            </select>

            <select
              value={uploadObjectiveId}
              onChange={(e) => setUploadObjectiveId(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-indigo-700 font-mono"
            >
              {uniqueObjectives.map((obj) => (
                <option key={obj} value={obj}>
                  Objektif {obj}
                </option>
              ))}
            </select>
          </div>
        </div>

        <EvidenceUploaderPanel
          unitCode={uploadUnitCode}
          objectiveId={uploadObjectiveId}
          compact={true}
          onUploaded={() => void fetchVault()}
        />
      </section>

      {/* Master Evidence Catalog Table */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-soft overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">
            Katalog Seluruh Objek Bukti Terunggah ({items.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 bg-white"
            >
              <option value="ALL">Semua Unit Kerja</option>
              {activeSkep.units.map((u) => (
                <option key={u.code} value={u.code}>
                  [{u.code}] {u.shortName}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 bg-white"
            >
              <option value="ALL">Semua Kategori Bukti</option>
              <option value="SURVEY_CLAIM">Pra-Survei Unit</option>
              <option value="INTERVIEW_VERIFIED">Wawancara GPO</option>
              <option value="CAPA_REMEDIATION">Remediasi CAPA</option>
            </select>

            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama berkas / SHA-256..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200"
              />
            </div>

            <button
              type="button"
              onClick={() => void fetchVault()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Segarkan
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500">
                <th className="py-3.5 px-5">Nama Berkas &amp; Catatan</th>
                <th className="py-3.5 px-4">Unit &amp; Objektif</th>
                <th className="py-3.5 px-4">Sidik Jari SHA-256 &amp; S3 Key</th>
                <th className="py-3.5 px-4">Status {ACTIVE_ORG_PROFILE.governanceUnitCode}</th>
                <th className="py-3.5 px-5 text-right">Aksi &amp; Uji Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-xs text-slate-500"
                  >
                    {loading
                      ? "Memuat daftar objek dari PostgreSQL & MinIO S3..."
                      : "Belum ada berkas bukti yang diunggah. Silakan pilih berkas PDF atau Gambar pada kotak unggah di atas."}
                  </td>
                </tr>
              ) : (
                items.map((ev) => {
                  const isPdf = ev.mimeType === "application/pdf";
                  const isImage = ev.mimeType.startsWith("image/");

                  return (
                    <tr key={ev.id} className="hover:bg-slate-50/70">
                      <td className="py-4 px-5 max-w-xs">
                        <div className="flex items-start gap-2.5">
                          {isImage ? (
                            <FileImage className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
                          ) : (
                            <FileText className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">
                              {ev.originalName}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {formatBytes(ev.sizeBytes)} •{" "}
                              {new Date(ev.createdAt).toLocaleDateString(
                                "id-ID"
                              )}
                            </p>
                            {ev.notes && (
                              <p className="text-[11px] text-slate-600 mt-0.5">
                                {ev.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-slate-900 text-cyan-300">
                            {ev.unitCode}
                          </span>
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                            {ev.objectiveId}
                          </span>
                        </div>
                        <span className="block text-[11px] text-slate-500 mt-1">
                          {ev.capaId
                            ? `Tiket ${ev.capaId}`
                            : `${ev.evidenceCategory} (Lvl ${ev.evalLevel})`}
                        </span>
                      </td>

                      <td className="py-4 px-4 font-mono text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(ev.sha256Hash);
                            pushToast("SHA-256 Tersalin", ev.sha256Hash, "info");
                          }}
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-800"
                        >
                          <Fingerprint className="h-3 w-3 text-indigo-600" />
                          <span>{ev.sha256Hash.slice(0, 22)}...</span>
                          <Copy className="h-2.5 w-2.5 text-slate-400" />
                        </button>
                        <span className="block text-[10px] text-slate-400 truncate max-w-xs mt-1">
                          {ev.storageDriver}: {ev.bucketName}/{ev.objectKey}
                        </span>
                      </td>

                      <td className="py-4 px-4">
                        {ev.verifiedByGpo ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Sah {ACTIVE_ORG_PROFILE.governanceUnitCode}
                          </span>
                        ) : (
                          <span className="inline-block text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800">
                            Menunggu Review
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {(isPdf || isImage) && (
                            <button
                              type="button"
                              onClick={() => setPreviewItem(ev)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Preview
                            </button>
                          )}
                          <a
                            href={`/api/evidence/${ev.id}/download?download=1`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </a>
                          <button
                            type="button"
                            disabled={verifyingId === ev.id}
                            onClick={() => void handleVerifySingle(ev, false)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-cyan-300 text-xs font-bold"
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${
                                verifyingId === ev.id ? "animate-spin" : ""
                              }`}
                            />
                            Uji Hash
                          </button>
                          {isGpo && !ev.verifiedByGpo && (
                            <button
                              type="button"
                              disabled={verifyingId === ev.id}
                              onClick={() => void handleVerifySingle(ev, true)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Sahkan
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Preview Modal */}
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
