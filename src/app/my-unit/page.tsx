"use client";

import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  FileText,
  Send,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useGovernanceStore } from "@/context/GovernanceStore";
import { resolveCapaOwnerForSkep } from "@/lib/cobit-engine";
import EvidenceUploaderPanel from "@/components/evidence/EvidenceUploaderPanel";

const MATURITY_CHOICES = [
  {
    score: 10,
    tag: "0% – 15% (Belum Ada Standar)",
    title: "Belum ada aturan tertulis maupun pencatatan rutin",
  },
  {
    score: 40,
    tag: "16% – 50% (Inisiatif Individu)",
    title: "Sudah berjalan di sebagian aktivitas tergantung PIC, belum seragam",
  },
  {
    score: 75,
    tag: "51% – 85% (Rutin Terpola)",
    title: "Sudah rutin berjalan & tercatat, namun dokumentasi belum 100% lengkap",
  },
  {
    score: 92,
    tag: ">85% (Terstandarisasi Penuh)",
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

  // If Division Head is logged in, include child departments under that division!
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

  const handleSaveSurvey = async (e: React.FormEvent) => {
    e.preventDefault();
    const payloadItems = myQuestions.map((q) => ({
      activityId: q.activityId,
      claimScore: draftClaims[q.activityId] ?? q.claimScore,
    }));
    await submitUnitSurveyBatch(payloadItems);
    pushToast(
      `Survei [${myUnit.code}] Tersimpan ke PostgreSQL`,
      "Klaim kesiapan proses unit Anda langsung muncul di Meja Wawancara {ACTIVE_ORG_PROFILE.governanceUnitCode} & terekam di AuditLog.",
      "success"
    );
  };

  return (
    <div className="space-y-7">
      {/* Unit Identity Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-indigo-200 text-xs font-semibold ring-1 ring-white/15">
              <Building2 className="h-3.5 w-3.5" />
              {currentUser?.threeLinesLabel ?? "Workspace Unit Kerja"} •{" "}
              {myUnit.skepLampiranRef}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              [{myUnit.code}] {myUnit.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Akun Aktif: <strong className="text-white">{currentUser?.email}</strong> — Halaman khusus bagi unit Anda untuk meninjau Tupoksi {activeSkep.skepNumber}, mengisi Pra-Survei COBIT 2019, dan menindaklanjuti CAPA.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              href={`/berita-acara?unit=${myUnit.code}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold ring-1 ring-white/20 transition"
            >
              Berita Acara Unit [{myUnit.code}]
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            {currentUser?.role === "GOV_POLICY_ADMIN" && (
              <Link
                href="/workbench"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold transition"
              >
                Meja Wawancara Semua Unit
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Full Verbatim Tupoksi Card for Logged-in Unit */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-soft p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Tugas Pokok dan Fungsi Resmi ({myUnit.tupoksiItems.length} Butir Lengkap Sesuai {activeSkep.skepNumber})
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-500">
            {myUnit.skepLampiranRef}
          </span>
        </div>

        <ol className="space-y-2.5 text-xs sm:text-sm text-slate-700 list-decimal pl-5 leading-relaxed">
          {myUnit.tupoksiItems.map((item, idx) => (
            <li key={idx} className="pl-1">
              {item}
            </li>
          ))}
        </ol>
      </section>

      {/* Department Self-Assessment Survey Section */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-soft p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Kuesioner Pra-Wawancara Departemen
            </span>
            <h2 className="text-lg font-bold text-slate-900 mt-0.5">
              Pengisian Kesiapan Proses COBIT 2019 — {myUnit.shortName} ({myQuestions.length} Proses)
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-indigo-50 text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            Tersinkron ke {ACTIVE_ORG_PROFILE.governanceUnitName}
          </span>
        </div>

        {myQuestions.length === 0 ? (
          <p className="text-xs text-slate-500 italic">
            Tidak ada kuesioner teknis langsung pada unit ini.
          </p>
        ) : (
          <form onSubmit={handleSaveSurvey} className="space-y-5">
            {myQuestions.map((q, idx) => {
              const selectedScore = draftClaims[q.activityId] ?? q.claimScore;
              return (
                <div
                  key={q.activityId}
                  className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                      <ClipboardList className="h-4 w-4" />
                      Proses {idx + 1} • {q.objectiveId} ({q.objectiveName})
                    </span>
                    <span className="text-xs font-semibold text-slate-600">
                      Skor Verifikasi Terakhir Governance:{" "}
                      <strong className="text-slate-900">
                        {q.verifiedScore}% (Rating {q.verifiedRating})
                      </strong>
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                    {q.translatedPrompt}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {MATURITY_CHOICES.map((opt) => {
                      const active = selectedScore === opt.score;
                      return (
                        <button
                          key={opt.score}
                          type="button"
                          onClick={() =>
                            setDraftClaims((prev) => ({
                              ...prev,
                              [q.activityId]: opt.score,
                            }))
                          }
                          className={`text-left p-3.5 rounded-xl border-2 transition ${
                            active
                              ? "border-indigo-600 bg-indigo-50/80"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <p className="text-[11px] font-bold text-indigo-700">
                            {opt.tag}
                          </p>
                          <p className="text-xs font-semibold text-slate-900 mt-1">
                            {opt.title}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-200">
                    <strong>Bukti yang perlu disiapkan saat sesi wawancara:</strong>{" "}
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

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition"
              >
                <Send className="h-4 w-4" />
                Simpan &amp; Kirim Klaim Survei Unit Saya
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Department CAPA Action Items */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-soft p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-600" />
            <h2 className="text-base font-bold text-slate-900">
              Tindak Lanjut Temuan (CAPA) Unit Saya ({myCapas.length})
            </h2>
          </div>
          <Link
            href="/capa"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            Lihat Papan CAPA Direktorat &rarr;
          </Link>
        </div>

        {myCapas.length === 0 ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>Tidak ada tiket temuan CAPA terbuka pada unit Anda saat ini.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myCapas.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-xl border border-slate-200 space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="font-mono px-2 py-0.5 rounded bg-slate-100">
                    {c.id} • {c.objectiveId}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800">
                    {c.status}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-900">{c.finding}</p>
                <p className="text-xs text-slate-600">
                  <strong>Rekomendasi:</strong> {c.recommendation}
                </p>
                {c.status !== "VERIFIED_CLOSED" && (
                  <div className="pt-1">
                    <EvidenceUploaderPanel
                      unitCode={myUnit.code}
                      objectiveId={c.objectiveId}
                      activityId={c.activityId}
                      capaId={c.id}
                      evidenceCategory="CAPA_REMEDIATION"
                      compact={true}
                    />
                  </div>
                )}
                <div className="pt-2 flex flex-wrap gap-2">
                  {c.status === "OPEN" && (
                    <button
                      type="button"
                      onClick={() => {
                        updateCapaStatus(c.id, "IN_PROGRESS");
                        pushToast(`${c.id} Diubah ke IN_PROGRESS`);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold"
                    >
                      Mulai Kerjakan SOP
                    </button>
                  )}
                  {c.status === "IN_PROGRESS" && (
                    <button
                      type="button"
                      onClick={() => {
                        updateCapaStatus(c.id, "EVIDENCE_UPLOADED");
                        pushToast(
                          `Bukti ${c.id} Dikirim`,
                          "Menunggu verifikasi penutupan oleh ${ACTIVE_ORG_PROFILE.governanceUnitName}."
                        );
                      }}
                      className="px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-bold"
                    >
                      Kirim Bukti Perbaikan ke {ACTIVE_ORG_PROFILE.governanceUnitCode}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
