"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Edit3,
  FilePlus2,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import { useGovernanceStore } from "@/context/GovernanceStore";
import { isGovernanceOperator } from "@/lib/auth";
import {
  COBIT_2019_40_OBJECTIVES,
  inferDomainFromObjectiveId,
  QuestionBankItem,
  sanitizeActivityCode,
} from "@/lib/question-bank";
import PageHeader from "@/components/ui/PageHeader";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { EmptyState, SkeletonCardList } from "@/components/ui/FeedbackStates";
import { CobitDomain } from "@/types/cobit";

interface QuestionFormState {
  activityId: string;
  objectiveId: string;
  objectiveName: string;
  practiceId: string;
  capabilityLevel: 2 | 3 | 4 | 5;
  targetLevel: 1 | 2 | 3 | 4 | 5;
  functionalScopeId: string;
  targetOrgCodes: string[];
  respondentRoleLabel: string;
  respondentQuote: string;
  standardText: string;
  translatedPrompt: string;
  evidenceText: string;
  sampleClaimScore: number;
  sampleDesignScore: number;
  sampleExecutionScore: number;
}

function createEmptyForm(defaultUnitCode: string): QuestionFormState {
  return {
    activityId: "",
    objectiveId: "APO01",
    objectiveName: "Managed I&T Management Framework",
    practiceId: "APO01.05",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId:
      ACTIVE_ORG_PROFILE.functionalScopes[0]?.id ?? "FUNC_CORP_GOV_RISK",
    targetOrgCodes: [defaultUnitCode],
    respondentRoleLabel: "",
    respondentQuote:
      "Prosedur dan bukti pelaksanaan sedang disiapkan untuk sesi verifikasi wawancara.",
    standardText:
      "Establish, maintain, and monitor governance/management practices for COBIT 2019 objective.",
    translatedPrompt: "",
    evidenceText:
      "Kebijakan / SOP tertulis yang disahkan\nRekaman / log bukti pelaksanaan di lapangan\nBerita acara review kepatuhan",
    sampleClaimScore: 72,
    sampleDesignScore: 45,
    sampleExecutionScore: 35,
  };
}

export default function QuestionBankEditorPage() {
  const {
    currentUser,
    activeSkep,
    functionalScopes,
    refreshFromServer,
    pushToast,
  } = useGovernanceStore();

  const isGovAdmin = isGovernanceOperator(currentUser?.role);
  const govCode = ACTIVE_ORG_PROFILE.governanceUnitCode;

  const [questions, setQuestions] = useState<QuestionBankItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  const [domainFilter, setDomainFilter] = useState<"ALL" | CobitDomain>("ALL");
  const [unitFilter, setUnitFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [editingActivityId, setEditingActivityId] = useState<string | null>(
    null
  );
  const [confirmTargetItem, setConfirmTargetItem] = useState<QuestionBankItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<boolean>(false);
  const [form, setForm] = useState<QuestionFormState>(() =>
    createEmptyForm(govCode)
  );

  const loadBank = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/question-bank", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setQuestions(Array.isArray(data.questions) ? data.questions : []);
      }
    } catch {
      // ignore offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBank();
  }, [loadBank]);

  const handleObjectiveChange = (nextObjId: string) => {
    const upper = nextObjId.toUpperCase();
    const meta = COBIT_2019_40_OBJECTIVES.find((o) => o.id === upper);
    setForm((prev) => ({
      ...prev,
      objectiveId: upper,
      objectiveName: meta ? meta.name : prev.objectiveName,
      practiceId:
        !editingActivityId && (!prev.practiceId || !prev.practiceId.startsWith(upper))
          ? `${upper}.01`
          : prev.practiceId,
      targetLevel: meta ? meta.defaultTargetLevel : prev.targetLevel,
    }));
  };

  const toggleTargetUnit = (code: string) => {
    setForm((prev) => {
      const exists = prev.targetOrgCodes.includes(code);
      const next = exists
        ? prev.targetOrgCodes.filter((c) => c !== code)
        : [...prev.targetOrgCodes, code];
      return {
        ...prev,
        targetOrgCodes: next.length > 0 ? next : [govCode],
      };
    });
  };

  const startNewQuestion = () => {
    setEditingActivityId(null);
    setForm(createEmptyForm(govCode));
  };

  const startEditQuestion = (item: QuestionBankItem) => {
    setEditingActivityId(item.activityId);
    setForm({
      activityId: item.activityId,
      objectiveId: item.objectiveId,
      objectiveName: item.objectiveName,
      practiceId: item.practiceId,
      capabilityLevel: item.capabilityLevel,
      targetLevel: item.targetLevel,
      functionalScopeId: item.functionalScopeId,
      targetOrgCodes: [...item.targetOrgCodes],
      respondentRoleLabel: item.respondentRoleLabel,
      respondentQuote: item.respondentQuote,
      standardText: item.standardText,
      translatedPrompt: item.translatedPrompt,
      evidenceText: item.evidenceItems.join("\n"),
      sampleClaimScore: item.sampleClaimScore,
      sampleDesignScore: item.sampleDesignScore,
      sampleExecutionScore: item.sampleExecutionScore,
    });
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isGovAdmin) {
      pushToast(
        `Akses Khusus ${govCode}`,
        `Hanya akun [${govCode}] ${ACTIVE_ORG_PROFILE.governanceUnitName} yang dapat menambah atau mengubah butir kuesioner.`,
        "warning"
      );
      return;
    }

    if (!form.translatedPrompt.trim()) {
      pushToast(
        "Pertanyaan Masih Kosong",
        "Tuliskan kalimat pertanyaan wawancara / kuesioner COBIT 2019 terlebih dahulu.",
        "warning"
      );
      return;
    }

    setSaving(true);
    try {
      const finalActivityId = sanitizeActivityCode(
        form.activityId,
        form.objectiveId
      );

      const res = await fetch("/api/question-bank", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activityId: finalActivityId,
          objectiveId: form.objectiveId,
          objectiveName: form.objectiveName,
          practiceId: form.practiceId,
          capabilityLevel: form.capabilityLevel,
          targetLevel: form.targetLevel,
          functionalScopeId: form.functionalScopeId,
          targetOrgCodes: form.targetOrgCodes,
          respondentRoleLabel: form.respondentRoleLabel,
          respondentQuote: form.respondentQuote,
          standardText: form.standardText,
          translatedPrompt: form.translatedPrompt,
          evidenceItems: form.evidenceText
            .split(/\r?\n|;/)
            .map((s) => s.trim())
            .filter(Boolean),
          sampleClaimScore: form.sampleClaimScore,
          sampleDesignScore: form.sampleDesignScore,
          sampleExecutionScore: form.sampleExecutionScore,
          isCustomAdded: !editingActivityId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        pushToast(
          "Gagal Menyimpan Pertanyaan",
          data.message || "Periksa data formulir.",
          "warning"
        );
        return;
      }

      await loadBank();
      await refreshFromServer(true);
      setEditingActivityId(data.item.activityId);
      setForm((prev) => ({ ...prev, activityId: data.item.activityId }));

      pushToast(
        editingActivityId
          ? `Pertanyaan ${data.item.activityId} Diperbarui!`
          : `Pertanyaan Baru ${data.item.activityId} Ditambahkan!`,
        `Langsung aktif di Interview Workbench, Workspace Unit (${form.targetOrgCodes.join(
          ", "
        )}), & AuditLog.`,
        "success"
      );
    } catch {
      pushToast(
        "Gangguan Koneksi Server",
        "Tidak dapat menyimpan ke endpoint /api/question-bank.",
        "warning"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOrReset = async (item: QuestionBankItem) => {
    if (!isGovAdmin) return;
    setDeletingItem(true);
    try {
      const res = await fetch(
        `/api/question-bank?activityId=${encodeURIComponent(item.activityId)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        const data = await res.json();
        if (editingActivityId === item.activityId) {
          startNewQuestion();
        }
        await loadBank();
        await refreshFromServer(true);
        pushToast(
          data.revertedToSeed
            ? `Butir ${item.activityId} Dikembalikan ke Bawaan`
            : `Butir Kustom ${item.activityId} Dihapus`,
          "Perubahan tersinkron ke database & AuditLog.",
          "info"
        );
      }
    } catch {
      pushToast("Gagal menghapus butir pertanyaan", undefined, "warning");
    } finally {
      setDeletingItem(false);
      setConfirmTargetItem(null);
    }
  };

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const matchDomain = domainFilter === "ALL" || q.domain === domainFilter;
      const matchUnit =
        unitFilter === "ALL" || q.targetOrgCodes.includes(unitFilter);
      const query = searchQuery.trim().toLowerCase();
      const matchSearch =
        !query ||
        q.activityId.toLowerCase().includes(query) ||
        q.objectiveId.toLowerCase().includes(query) ||
        q.objectiveName.toLowerCase().includes(query) ||
        q.translatedPrompt.toLowerCase().includes(query) ||
        q.targetOrgCodes.some((c) => c.toLowerCase().includes(query));
      return matchDomain && matchUnit && matchSearch;
    });
  }, [questions, domainFilter, unitFilter, searchQuery]);

  const customCount = questions.filter((q) => q.isCustomAdded).length;
  const activeDomainPreview = inferDomainFromObjectiveId(form.objectiveId);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={`Otoritas ${govCode} (${ACTIVE_ORG_PROFILE.governanceUnitName}) • Katalog 40 Objektif COBIT 2019`}
        icon={BookOpen}
        title="Editor Bank Pertanyaan COBIT 2019"
        description={
          <span>
            Tambah butir pertanyaan baru atau ubah kalimat pertanyaan, unit sasaran, target level, serta <em>checklist</em> bukti langsung dari aplikasi. Perubahan tersimpan ke PostgreSQL dan langsung muncul di <strong>Meja Wawancara</strong> serta <strong>Workspace Unit Saya</strong>.
          </span>
        }
        actions={
          <button type="button" onClick={startNewQuestion} className="gov-btn-primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Butir Baru
          </button>
        }
      />

      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-soft">
          <p className="text-xs font-bold uppercase text-slate-400">
            Total Butir di Bank Pertanyaan
          </p>
          <p className="text-3xl font-bold text-slate-900 mt-2">
            {questions.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Aktif untuk seluruh unit {activeSkep.skepNumber}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-soft">
          <p className="text-xs font-bold uppercase text-slate-400">
            Butir Kustom Ditambahkan via Web
          </p>
          <p className="text-3xl font-bold text-indigo-600 mt-2">
            {customCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Tersimpan permanen di tabel PostgreSQL
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-soft">
          <p className="text-xs font-bold uppercase text-slate-400">
            Referensi Katalog Standar
          </p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-2">
            40 Objektif COBIT
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Domain EDM • APO • BAI • DSS • MEA
          </p>
        </div>
      </section>

      {/* Main Split: Left Editor Form (5 Cols) + Right Question Bank Catalog (7 Cols) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT 5 COLS: Web Question Editor Form */}
        <form
          onSubmit={handleSaveQuestion}
          className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-soft p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <FilePlus2 className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">
                {editingActivityId
                  ? `Ubah Butir: ${editingActivityId}`
                  : "Buat Butir Pertanyaan COBIT Baru"}
              </h2>
            </div>

            {editingActivityId && (
              <button
                type="button"
                onClick={startNewQuestion}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900"
              >
                <X className="h-3.5 w-3.5" />
                Mode Baru
              </button>
            )}
          </div>

          {!isGovAdmin && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <strong>Mode Baca:</strong> Login menggunakan akun{" "}
              <strong>{govCode}</strong> untuk menambah, mengedit, atau menghapus butir pertanyaan.
            </div>
          )}

          {/* Objective COBIT 2019 Picker + Domain Badge */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Objektif COBIT 2019 (40 Objektif)
              </label>
              <select
                value={form.objectiveId}
                onChange={(e) => handleObjectiveChange(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-900"
              >
                {COBIT_2019_40_OBJECTIVES.map((obj) => (
                  <option key={obj.id} value={obj.id}>
                    {obj.id} ({obj.domain}) — {obj.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Kode Aktivitas Unik{" "}
                <span className="text-[10px] font-normal text-indigo-600">
                  (Domain: {activeDomainPreview})
                </span>
              </label>
              <input
                type="text"
                disabled={Boolean(editingActivityId)}
                value={form.activityId}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, activityId: e.target.value }))
                }
                placeholder={`Otomatis (mis: ${form.objectiveId}.01.C101)`}
                className="w-full p-2.5 rounded-xl border border-slate-200 font-mono font-semibold disabled:bg-slate-100"
              />
            </div>
          </div>

          {/* Nama Objektif & Target Capability Level */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">
                Judul / Nama Objektif Proses
              </label>
              <input
                type="text"
                required
                value={form.objectiveName}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    objectiveName: e.target.value,
                  }))
                }
                className="w-full p-2.5 rounded-xl border border-slate-200"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Target Level
              </label>
              <select
                value={form.targetLevel}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    targetLevel: Number(
                      e.target.value
                    ) as QuestionFormState["targetLevel"],
                  }))
                }
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-bold"
              >
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <option key={lvl} value={lvl}>
                    Level {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Functional Scope Anchor */}
          <div className="text-xs">
            <label className="block font-bold text-slate-700 mb-1">
              Jangkar Kapabilitas Fungsional (Ketahanan Re-Org)
            </label>
            <select
              value={form.functionalScopeId}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  functionalScopeId: e.target.value,
                }))
              }
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-medium"
            >
              {functionalScopes.map((fs) => (
                <option key={fs.id} value={fs.id}>
                  {fs.id} — {fs.name}
                </option>
              ))}
            </select>
          </div>

          {/* Target Unit Codes Multi-Select Chips */}
          <div className="text-xs space-y-1.5">
            <label className="block font-bold text-slate-700">
              Unit Kerja Sasaran Pertanyaan (Klik untuk Pilih/Lepas):
            </label>
            <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl border border-slate-200 bg-slate-50 max-h-28 overflow-y-auto">
              {activeSkep.units
                .filter((u) => u.unitType !== "DIVISION")
                .map((u) => {
                  const selected = form.targetOrgCodes.includes(u.code);
                  return (
                    <button
                      key={u.code}
                      type="button"
                      onClick={() => toggleTargetUnit(u.code)}
                      className={`font-mono text-[11px] font-bold px-2 py-1 rounded-lg border transition ${
                        selected
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-slate-700 border-slate-200 hover:border-indigo-300"
                      }`}
                    >
                      {u.code}
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Main Interview / Survey Prompt */}
          <div className="text-xs">
            <label className="block font-bold text-slate-700 mb-1">
              Kalimat Pertanyaan Wawancara / Survei Responden *
            </label>
            <textarea
              rows={3}
              required
              value={form.translatedPrompt}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  translatedPrompt: e.target.value,
                }))
              }
              placeholder="Contoh: Apakah unit sudah memiliki SOP tertulis dan rekaman log pengecekan rutin yang dapat diaudit setiap bulan?"
              className="w-full p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          {/* Evidence Checklist Items (1 per line) */}
          <div className="text-xs">
            <label className="block font-bold text-slate-700 mb-1">
              Butir Bukti Wajib Diperiksa (1 Bukti per Baris)
            </label>
            <textarea
              rows={3}
              value={form.evidenceText}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  evidenceText: e.target.value,
                }))
              }
              className="w-full p-3 rounded-xl border border-slate-200 font-mono text-[11px]"
            />
          </div>

          {/* Optional Official COBIT Standard Reference */}
          <div className="text-xs">
            <label className="block font-bold text-slate-700 mb-1">
              Referensi Standar Resmi COBIT 2019 (Opsional)
            </label>
            <input
              type="text"
              value={form.standardText}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, standardText: e.target.value }))
              }
              className="w-full p-2.5 rounded-xl border border-slate-200 text-[11px]"
            />
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={saving || !isGovAdmin}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm transition"
            >
              <Save className="h-4 w-4" />
              {saving
                ? "Menyimpan ke PostgreSQL..."
                : editingActivityId
                ? `Simpan Perubahan (${editingActivityId})`
                : "Simpan Pertanyaan Baru ke Bank"}
            </button>
          </div>
        </form>

        {/* RIGHT 7 COLS: Searchable & Filterable Question Bank List */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-soft overflow-hidden">
          <div className="p-5 border-b border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-indigo-600" />
                <h2 className="text-base font-bold text-slate-900">
                  Daftar Butir Pertanyaan Aktif ({filteredQuestions.length})
                </h2>
              </div>

              <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl">
                {(["ALL", "EDM", "APO", "BAI", "DSS", "MEA"] as const).map(
                  (dom) => (
                    <button
                      key={dom}
                      type="button"
                      onClick={() => setDomainFilter(dom)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                        domainFilter === dom
                          ? "bg-white text-indigo-700 shadow-sm"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {dom}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <select
                value={unitFilter}
                onChange={(e) => setUnitFilter(e.target.value)}
                className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700"
              >
                <option value="ALL">Semua Unit Sasaran</option>
                {activeSkep.units
                  .filter((u) => u.unitType !== "DIVISION")
                  .map((u) => (
                    <option key={u.code} value={u.code}>
                      [{u.code}] {u.shortName}
                    </option>
                  ))}
              </select>

              <div className="relative flex-1">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kode objektif (APO14, DSS05), kata kunci pertanyaan, atau kode unit..."
                  className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>
            </div>
          </div>

          <div className="divide-y divide-slate-200/70 max-h-[820px] overflow-y-auto">
            {loading ? (
              <div className="p-5">
                <SkeletonCardList count={3} />
              </div>
            ) : filteredQuestions.length === 0 ? (
              <EmptyState
                title="Tidak Ada Butir Pertanyaan yang Cocok"
                description="Ubah filter domain, unit kerja, atau kata kunci pencarian."
                actionLabel="Reset Filter"
                onAction={() => {
                  setDomainFilter("ALL");
                  setUnitFilter("ALL");
                  setSearchQuery("");
                }}
              />
            ) : (
              filteredQuestions.map((item) => (
                <div
                  key={item.activityId}
                  className={`p-5 space-y-2.5 transition ${
                    editingActivityId === item.activityId
                      ? "bg-indigo-50/50"
                      : "hover:bg-slate-50/60"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-slate-900 text-cyan-300">
                        {item.objectiveId}
                      </span>
                      <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {item.activityId}
                      </span>
                      {item.isCustomAdded && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                          <Sparkles className="h-3 w-3" />
                          Kustom Web
                        </span>
                      )}
                      {item.targetOrgCodes.map((uc) => (
                        <span
                          key={uc}
                          className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20"
                        >
                          {uc}
                        </span>
                      ))}
                    </div>

                    <span className="text-[11px] font-bold text-slate-500">
                      Target Lvl {item.targetLevel}
                    </span>
                  </div>

                  <p className="text-xs font-bold text-slate-800">
                    {item.objectiveName}
                  </p>

                  <p className="text-xs sm:text-sm text-slate-900 leading-relaxed">
                    {item.translatedPrompt}
                  </p>

                  <div className="text-[11px] text-slate-500">
                    <strong>Bukti ({item.evidenceItems.length}):</strong>{" "}
                    {item.evidenceChecklist}
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/workbench?unit=${item.targetOrgCodes[0]}&act=${item.activityId}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800"
                    >
                      Buka di Workbench
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>

                    {isGovAdmin && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEditQuestion(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-800 hover:text-indigo-700 text-xs font-bold transition"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit Butir
                        </button>

                        {item.isCustomAdded ? (
                          <button
                            type="button"
                            onClick={() => setConfirmTargetItem(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Hapus
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmTargetItem(item)}
                            title="Kembalikan ke teks bawaan profil"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-amber-50 text-slate-600 hover:text-amber-800 text-xs font-semibold transition"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Reset Bawaan
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(confirmTargetItem)}
        title={
          confirmTargetItem?.isCustomAdded
            ? `Hapus Butir Pertanyaan ${confirmTargetItem.activityId}?`
            : `Kembalikan Butir ${confirmTargetItem?.activityId ?? ""} ke Teks Bawaan?`
        }
        description={
          confirmTargetItem?.isCustomAdded
            ? "Butir pertanyaan kustom ini akan dihapus dari Bank Pertanyaan dan dicatat pada AuditLog."
            : "Seluruh perubahan teks pada butir bawaan ini akan dikembalikan ke versi standar profil."
        }
        confirmLabel={confirmTargetItem?.isCustomAdded ? "Ya, Hapus Butir" : "Ya, Reset Bawaan"}
        tone={confirmTargetItem?.isCustomAdded ? "danger" : "warning"}
        loading={deletingItem}
        onConfirm={() => {
          if (confirmTargetItem) void handleDeleteOrReset(confirmTargetItem);
        }}
        onCancel={() => setConfirmTargetItem(null)}
      />

      {/* Bottom Note */}
      <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center gap-2.5 text-xs text-emerald-950">
        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
        <span>
          Setiap penambahan atau perubahan butir pertanyaan di halaman ini otomatis tercatat pada <strong>Live Audit Trail</strong> dan langsung tersedia untuk unit kerja yang dipilih.
        </span>
      </div>
    </div>
  );
}
