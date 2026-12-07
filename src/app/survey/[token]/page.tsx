"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  Link as LinkIcon,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useGovernanceStore } from "@/context/GovernanceStore";
import EvidenceUploaderPanel from "@/components/evidence/EvidenceUploaderPanel";

const MATURITY_OPTIONS = [
  {
    score: 10,
    badge: "Belum Ada Standar",
    title: "Belum ada aturan tertulis maupun pencatatan rutin",
    desc: "Dikerjakan secara reaktif bila diminta saja (0% – 15%)",
  },
  {
    score: 40,
    badge: "Inisiatif Individu",
    title: "Berjalan sesekali tergantung PIC, belum seragam",
    desc: "Sudah dilakukan di sebagian proyek lewat chat/informal (16% – 50%)",
  },
  {
    score: 75,
    badge: "Rutin Terpola",
    title: "Sudah rutin dijalankan, namun bukti belum 100% lengkap",
    desc: "Ada panduan kerja & tiket tercatat di sebagian besar aktivitas (51% – 85%)",
  },
  {
    score: 92,
    badge: "Terstandarisasi Penuh",
    title: "Sesuai SOP resmi, konsisten, & seluruh bukti terekam rapi",
    desc: "Selalu melalui approval formal dan siap diaudit kapan saja (>85%)",
  },
];

const PERSONA_GROUPS = [
  { label: "OPD • Produk, Delivery & Tribe (DEV, DLV, TRB)", codes: ["DEV", "DLV", "TRB"] },
  { label: "COM • Komersial & Aliansi (ENT, PUB, MKT, PRT)", codes: ["ENT", "PUB", "MKT", "PRT"] },
  { label: "SEC & PKI • Cloud Ops/Sec & Trust (SEC, PKI)", codes: ["SEC", "PKI"] },
  { label: "STR • Governance, Arsitektur & QA (GRC, ARC, QAE)", codes: ["GRC", "ARC", "QAE"] },
];

export default function RespondentMagicSurveyPage({
  params,
}: {
  params: { token: string };
}) {
  const { records, submitUnitSurveyBatch, pushToast } = useGovernanceStore();

  const initialPersonaIdx = useMemo(() => {
    const upperToken = (params.token || "").toUpperCase();
    const foundIdx = PERSONA_GROUPS.findIndex((pg) =>
      pg.codes.some((code) => upperToken.includes(code))
    );
    return foundIdx >= 0 ? foundIdx : 0;
  }, [params.token]);

  const [personaIdx, setPersonaIdx] = useState(initialPersonaIdx);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [evidenceLinks, setEvidenceLinks] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const activeCodes = PERSONA_GROUPS[personaIdx].codes;
  const questions = records.filter(
    (r) =>
      r.resolvedUnitCodes.some((c) => activeCodes.includes(c)) ||
      r.targetOrgCodes.some((c) => activeCodes.includes(c))
  );

  const answeredCount = questions.filter(
    (q) => answers[q.activityId] !== undefined
  ).length;
  const progressPct = Math.round(
    (answeredCount / (questions.length || 1)) * 100
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const batch = questions.map((q) => ({
      activityId: q.activityId,
      claimScore: answers[q.activityId] ?? q.claimScore,
      evidenceUrl: evidenceLinks[q.activityId] || undefined,
    }));
    await submitUnitSurveyBatch(batch, params.token);
    setSubmitted(true);
    pushToast(
      "Pra-Survei Tersimpan ke PostgreSQL!",
      "Skor klaim responden & jejak audit telah masuk ke Meja Kerja Wawancara GPO.",
      "success"
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-soft p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20">
            <ShieldCheck className="h-3.5 w-3.5" />
            Magic-Link Survey • Token: {params.token}
          </span>

          {/* Simulator Persona Switcher */}
          <div className="flex flex-wrap gap-1.5">
            {PERSONA_GROUPS.map((p, idx) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setPersonaIdx(idx);
                  setSubmitted(false);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                  personaIdx === idx
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <h1 className="text-2xl font-bold text-slate-900 mt-4">
          Pra-Survei Kesiapan Proses — {PERSONA_GROUPS[personaIdx].label}
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
          Pilih kondisi yang paling menggambarkan cara kerja riil di unit kerja Anda ({activeCodes.join(", ")}). Tim{" "}
          <strong>GRC (IT Governance, Risk &amp; Policy Dept)</strong> akan memvalidasinya bersama Anda saat sesi wawancara.
        </p>

        {/* Progress Bar */}
        <div className="mt-5">
          <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1.5">
            <span>Progres Pengisian</span>
            <span>
              {answeredCount}/{questions.length} Pertanyaan ({progressPct}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {submitted ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-8 text-center space-y-3">
          <div className="h-12 w-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-md">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-emerald-950">
            Terima kasih! Pra-Survei Unit ({activeCodes.join(", ")}) Telah Tersimpan
          </h2>
          <p className="text-sm text-emerald-800 max-w-lg mx-auto">
            Jawaban klaim awal Anda telah masuk ke antrean{" "}
            <strong>Interview Workbench GRC</strong> untuk sesi verifikasi bukti.
          </p>
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-emerald-900 text-xs font-bold border border-emerald-300 hover:bg-emerald-100 transition"
          >
            Ubah Jawaban Survei
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {questions.map((q, qIdx) => {
            const currentVal = answers[q.activityId] ?? q.claimScore;

            return (
              <div
                key={q.activityId}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-soft p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                    <ClipboardList className="h-4 w-4" />
                    Pertanyaan {qIdx + 1} • Unit: {q.resolvedUnitCodes.join(", ")}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    Ref: {q.objectiveId}
                  </span>
                </div>

                <p className="text-base font-semibold text-slate-900 leading-relaxed">
                  {q.translatedPrompt}
                </p>

                {/* 4 Tactile Option Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {MATURITY_OPTIONS.map((opt) => {
                    const selected = currentVal === opt.score;
                    return (
                      <button
                        key={opt.score}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({
                            ...prev,
                            [q.activityId]: opt.score,
                          }))
                        }
                        className={`text-left p-4 rounded-xl border-2 transition ${
                          selected
                            ? "border-indigo-600 bg-indigo-50/60 shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                            {opt.badge}
                          </span>
                          <span className="text-xs font-bold text-slate-900">
                            {opt.score}%
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-900">
                          {opt.title}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1">
                          {opt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Physical Evidence File Upload to MinIO S3 */}
                <div className="pt-2">
                  <EvidenceUploaderPanel
                    unitCode={q.resolvedUnitCodes[0] ?? "GRC"}
                    objectiveId={q.objectiveId}
                    activityId={q.activityId}
                    evidenceCategory="SURVEY_CLAIM"
                    magicToken={params.token}
                    compact={true}
                  />
                </div>

                {/* Evidence Link Input */}
                <div className="pt-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Tautan Contoh Bukti Pendukung Awal (Jira / Confluence / Drive — Opsional)
                  </label>
                  <div className="relative">
                    <LinkIcon className="h-3.5 w-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={evidenceLinks[q.activityId] ?? ""}
                      onChange={(e) =>
                        setEvidenceLinks((prev) => ({
                          ...prev,
                          [q.activityId]: e.target.value,
                        }))
                      }
                      placeholder={`Contoh bukti: ${q.evidenceChecklist}`}
                      className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                  </div>
                </div>
              </div>
            );
          })}

          <div className="flex items-center justify-between bg-white p-5 rounded-2xl border border-slate-200/80 shadow-soft">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Sparkles className="h-4 w-4 text-indigo-500" />
              <span>Jawaban otomatis tersinkron ke Meja Kerja GRC (IT Governance, Risk &amp; Policy)</span>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition"
            >
              <Send className="h-4 w-4" />
              Kirim Pra-Survei Unit
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
