"use client";

import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  FileText,
  Send,
  ShieldAlert,
} from "lucide-react";
import { useGovernanceStore } from "@/context/GovernanceStore";
import { resolveCapaOwnerForSkep } from "@/lib/cobit-engine";
import { evaluateCapaDueStatus } from "@/lib/ux-helpers";
import EvidenceUploaderPanel from "@/components/evidence/EvidenceUploaderPanel";
import PageHeader from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/FeedbackStates";

const MATURITY_CHOICES = [
  {
    score: 10,
    tag: "0% – 15% • Belum Ada Standar",
    title: "Belum ada aturan tertulis maupun pencatatan rutin",
  },
  {
    score: 40,
    tag: "16% – 50% • Inisiatif Individu",
    title: "Sudah berjalan di sebagian aktivitas tergantung PIC, belum seragam",
  },
  {
    score: 75,
    tag: "51% – 85% • Rutin Terpola",
    title: "Sudah rutin berjalan & tercatat, namun dokumentasi belum 100% lengkap",
  },
  {
    score: 92,
    tag: ">85% • Terstandarisasi Penuh",
    title: "Sesuai SOP resmi tertulis, konsisten, & seluruh bukti siap diaudit",
  },
];

export default function MyDepartmentWorkspacePage() {
  const {
    currentUser,
    activeSkep,
    records,
    capaList,
    submitUnitSurveyBatch,
    updateCapaStatus,
    pushToast,
  } = useGovernanceStore();

  const unitCode = currentUser?.unitCode ?? ACTIVE_ORG_PROFILE.governanceUnitCode;
  const myUnit =
    activeSkep.units.find((u) => u.code === unitCode) ?? activeSkep.units[0];

  const childCodes = activeSkep.units
    .filter((u) => u.parentCode === myUnit.code)
    .map((u) => u.code);
  const relevantCodes = [myUnit.code, ...childCodes];

  const myQuestions = records.filter(
    (r) =>
      r.resolvedUnitCodes.some((c) => relevantCodes.includes(c)) ||
      r.targetOrgCodes.some((c) => relevantCodes.includes(c))
  );

  const myCapas = capaList.filter((c) => {
    const resolved = resolveCapaOwnerForSkep(c, activeSkep.units);
    return (
      relevantCodes.includes(resolved.resolvedUnitCode) ||
      relevantCodes.includes(c.unitCode)
    );
  });

  const [draftClaims, setDraftClaims] = useState<Record<string, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showTupoksi, setShowTupoksi] = useState(false);

  const dirtyCount = Object.keys(draftClaims).filter((actId) => {
    const orig = myQuestions.find((q) => q.activityId === actId);
    return orig && draftClaims[actId] !== orig.claimScore;
  }).length;

  const openCapasCount = myCapas.filter(
    (c) => c.status !== "VERIFIED_CLOSED"
  ).length;

  const handleSaveSurvey = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payloadItems = myQuestions.map((q) => ({
        activityId: q.activityId,
        claimScore: draftClaims[q.activityId] ?? q.claimScore,
      }));
      await submitUnitSurveyBatch(payloadItems);
      setDraftClaims({});
      pushToast(
        `Survei [${myUnit.code}] Tersimpan ke PostgreSQL`,
        `Klaim kesiapan proses unit Anda langsung muncul di Meja Wawancara ${ACTIVE_ORG_PROFILE.governanceUnitCode} & terekam di AuditLog.`,
        "success"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${currentUser?.threeLinesLabel ?? "Workspace Unit Kerja"} • ${activeSkep.skepNumber}`}
        icon={Building2}
        title={`[${myUnit.code}] ${myUnit.name}`}
        description={
          <span>
            Akun aktif:{" "}
            <strong className="text-slate-800">
              {currentUser?.email ?? myUnit.defaultAccountEmail}
            </strong>{" "}
            — Isi pra-survei kesiapan proses COBIT 2019, lampirkan dokumen bukti fisik S3, dan pantau penyelesaian tiket CAPA unit Anda.
          </span>
        }
        actions={
          <>
            <Link
              href={`/berita-acara?unit=${myUnit.code}`}
              className="gov-btn-secondary"
            >
              Berita Acara [{myUnit.code}]
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            {currentUser?.role === "GOV_POLICY_ADMIN" && (
              <Link href="/workbench" className="gov-btn-primary">
                Meja Wawancara
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </>
        }
      />

      {/* Quick Unit Summary Bar */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="gov-card p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">
            Proses COBIT Terpetakan
          </p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {myQuestions.length} Proses
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Sesuai mandat fungsional unit
          </p>
        </div>
        <div className="gov-card p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">
            Status Draf Survei
          </p>
          <p
            className={`text-2xl font-bold mt-1 ${
              dirtyCount > 0 ? "text-amber-600" : "text-emerald-600"
            }`}
          >
            {dirtyCount > 0 ? `${dirtyCount} Belum Disimpan` : "Tersinkron"}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {dirtyCount > 0
              ? "Klik Simpan Survei di bagian bawah formulir"
              : "Seluruh jawaban tersimpan di server"}
          </p>
        </div>
        <div className="gov-card p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">
            Tindak Lanjut CAPA Aktif
          </p>
          <p
            className={`text-2xl font-bold mt-1 ${
              openCapasCount > 0 ? "text-rose-600" : "text-emerald-600"
            }`}
          >
            {openCapasCount} Tiket
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Total riwayat CAPA unit: {myCapas.length}
          </p>
        </div>
      </section>

      {/* Collapsible Official Tupoksi Reference */}
      <section className="gov-card overflow-hidden">
        <button
          type="button"
          aria-expanded={showTupoksi}
          onClick={() => setShowTupoksi((v) => !v)}
          className="w-full px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition"
        >
          <div className="flex items-center gap-2.5">
            <FileText className="h-4 w-4 text-indigo-600 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Acuan Tugas Pokok &amp; Fungsi Resmi ({myUnit.tupoksiItems.length} Butir — {activeSkep.skepNumber})
              </h2>
              <p className="text-xs text-slate-500">{myUnit.skepLampiranRef}</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 shrink-0">
            {showTupoksi ? "Sembunyikan" : "Tampilkan Rincian"}
            {showTupoksi ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </span>
        </button>

        {showTupoksi && (
          <div className="px-6 pb-6 pt-2 border-t border-slate-100">
            <ol className="space-y-2 text-xs sm:text-sm text-slate-700 list-decimal pl-5 leading-relaxed">
              {myUnit.tupoksiItems.map((item, idx) => (
                <li key={idx} className="pl-1">
                  {item}
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>

      {/* Self-Assessment Survey Section */}
      <section className="gov-card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Kuesioner Pra-Wawancara Unit
            </span>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5">
              Kesiapan Proses COBIT 2019 — {myUnit.shortName}
            </h2>
          </div>
          {dirtyCount > 0 && (
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
              {dirtyCount} perubahan belum disimpan
            </span>
          )}
        </div>

        {myQuestions.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Belum Ada Kuesioner pada Unit Ini"
            description="Unit ini berperan sebagai pengarah/pemantau atau belum memiliki butir pertanyaan teknis langsung."
            compact
          />
        ) : (
          <form onSubmit={handleSaveSurvey} className="space-y-5">
            {myQuestions.map((q, idx) => {
              const selectedScore = draftClaims[q.activityId] ?? q.claimScore;
              return (
                <div
                  key={q.activityId}
                  className="p-5 rounded-2xl border border-slate-200 bg-slate-50/40 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                      <ClipboardList className="h-4 w-4" aria-hidden="true" />
                      Proses {idx + 1} • {q.objectiveId} ({q.objectiveName})
                    </span>
                    <span className="text-xs font-medium text-slate-600">
                      Verifikasi {ACTIVE_ORG_PROFILE.governanceUnitCode}:{" "}
                      <strong className="text-slate-900">
                        {q.verifiedScore}% ({q.verifiedRating} • Lvl {q.achievedLevel}/Target {q.targetLevel})
                      </strong>
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                    {q.translatedPrompt}
                  </p>

                  <div
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                    role="group"
                    aria-label={`Pilihan kesiapan ${q.objectiveId}`}
                  >
                    {MATURITY_CHOICES.map((opt) => {
                      const active = selectedScore === opt.score;
                      return (
                        <button
                          key={opt.score}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setDraftClaims((prev) => ({
                              ...prev,
                              [q.activityId]: opt.score,
                            }))
                          }
                          className={`text-left p-3.5 rounded-xl border-2 transition flex items-start justify-between gap-2 ${
                            active
                              ? "border-indigo-600 bg-indigo-50/80 shadow-xs"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <div>
                            <p className="text-[11px] font-bold text-indigo-700">
                              {opt.tag}
                            </p>
                            <p className="text-xs font-semibold text-slate-900 mt-1">
                              {opt.title}
                            </p>
                          </div>
                          {active && (
                            <CheckCircle2
                              className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-200">
                    <strong>Checklist bukti wawancara:</strong>{" "}
                    {q.evidenceChecklist}
                  </div>

                  <EvidenceUploaderPanel
                    unitCode={myUnit.code}
                    objectiveId={q.objectiveId}
                    activityId={q.activityId}
                    evalLevel={q.headlineEvalLevel}
                    evidenceCategory="SURVEY_CLAIM"
                    compact={true}
                  />
                </div>
              );
            })}

            <div className="sticky bottom-4 z-10 bg-white/95 p-4 rounded-xl border border-slate-200 shadow-md flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-600">
                {dirtyCount > 0
                  ? `Terdapat ${dirtyCount} jawaban yang telah diubah dan siap dikirim.`
                  : "Anda dapat memperbarui klaim kesiapan proses kapan saja sebelum wawancara dikunci."}
              </span>
              <div className="flex items-center gap-2">
                {dirtyCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setDraftClaims({})}
                    className="gov-btn-secondary"
                  >
                    Batalkan Perubahan
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="gov-btn-primary"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {isSubmitting
                    ? "Menyimpan ke Server..."
                    : "Simpan & Kirim Survei Unit"}
                </button>
              </div>
            </div>
          </form>
        )}
      </section>

      {/* Department CAPA Action Items */}
      <section className="gov-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-900">
              Tindak Lanjut Temuan (CAPA) Unit Saya ({myCapas.length})
            </h2>
          </div>
          <Link
            href="/capa"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            Buka Papan CAPA Lengkap &rarr;
          </Link>
        </div>

        {myCapas.length === 0 ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>
              Tidak ada tiket temuan CAPA terbuka pada unit Anda saat ini.
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myCapas.map((c) => {
              const dueMeta = evaluateCapaDueStatus(c.dueDate, c.status);
              return (
                <div
                  key={c.id}
                  className="p-4 rounded-xl border border-slate-200 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                    <span className="font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                      {c.id} • {c.objectiveId}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800">
                      {c.status}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-900 leading-relaxed">
                    {c.finding}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    <strong>Rekomendasi:</strong> {c.recommendation}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md ${dueMeta.badgeClass}`}
                    >
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {dueMeta.label}
                    </span>
                  </div>

                  {c.status !== "VERIFIED_CLOSED" && (
                    <EvidenceUploaderPanel
                      unitCode={myUnit.code}
                      objectiveId={c.objectiveId}
                      activityId={c.activityId}
                      capaId={c.id}
                      evidenceCategory="CAPA_REMEDIATION"
                      compact={true}
                    />
                  )}

                  <div className="pt-2 flex flex-wrap gap-2">
                    {c.status === "OPEN" && (
                      <button
                        type="button"
                        onClick={() => {
                          updateCapaStatus(c.id, "IN_PROGRESS");
                          pushToast(
                            `${c.id} Diubah ke IN_PROGRESS`,
                            "Silakan unggah dokumen bukti perbaikan setelah selesai."
                          );
                        }}
                        className="gov-btn-primary py-1.5"
                      >
                        Mulai Kerjakan Perbaikan
                      </button>
                    )}
                    {c.status === "IN_PROGRESS" && (
                      <button
                        type="button"
                        onClick={() => {
                          updateCapaStatus(c.id, "EVIDENCE_UPLOADED");
                          pushToast(
                            `Bukti ${c.id} Dikirim`,
                            `Menunggu verifikasi penutupan oleh ${ACTIVE_ORG_PROFILE.governanceUnitName}.`
                          );
                        }}
                        className="gov-btn-secondary py-1.5 border-sky-300 text-sky-800 bg-sky-50 hover:bg-sky-100"
                      >
                        Ajukan Verifikasi ke {ACTIVE_ORG_PROFILE.governanceUnitCode}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
