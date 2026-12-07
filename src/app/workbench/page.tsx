"use client";

import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  FilePlus2,
  FileSignature,
  FileText,
  Lock,
  MessageSquareQuote,
  Save,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Square,
  Unlock,
} from "lucide-react";
import { AssessmentRecord, useGovernanceStore } from "@/context/GovernanceStore";
import { isGovernanceOperator } from "@/lib/auth";
import {
  computeVerifiedActivityScore,
  evaluateObjectiveCapability,
  getNPLFMeta,
  mapScoreToNPLF,
} from "@/lib/cobit-engine";
import EvidenceUploaderPanel from "@/components/evidence/EvidenceUploaderPanel";
import {
  COBIT_CAPABILITY_LEVELS,
  getLevelEvaluationRubric,
} from "@/lib/design-factors";
import {
  EvaluableLevel,
  OrgUnitNode,
  TargetCapabilityLevel,
} from "@/types/cobit";
import { EmptyState } from "@/components/ui/FeedbackStates";

const PRESETS = [
  { code: "N", label: "Not Achieved (10%)", design: 10, exec: 10 },
  { code: "P", label: "Partially (38%)", design: 40, exec: 36 },
  { code: "L", label: "Largely (72%)", design: 75, exec: 70 },
  { code: "F", label: "Fully Achieved (91%)", design: 92, exec: 90 },
];

const DIVISION_FILTER_TABS = ACTIVE_ORG_PROFILE.workbenchDivisionTabs;

function getUnitGroupKey(unit: OrgUnitNode): string {
  for (const tab of DIVISION_FILTER_TABS) {
    if (
      tab.rootDivisionCode &&
      (unit.code === tab.rootDivisionCode ||
        unit.parentCode === tab.rootDivisionCode)
    ) {
      return tab.key;
    }
  }
  return "EXEC";
}

function resolveRecordsForSelectedUnit(
  unit: OrgUnitNode,
  allUnits: OrgUnitNode[],
  allRecords: AssessmentRecord[]
): AssessmentRecord[] {
  if (unit.unitType === "DIVISION") {
    const childCodes = allUnits
      .filter((u) => u.parentCode === unit.code)
      .map((u) => u.code);
    const scopeCodes = [unit.code, ...childCodes];
    return allRecords.filter(
      (r) =>
        r.resolvedUnitCodes.some((c) => scopeCodes.includes(c)) ||
        r.targetOrgCodes.some((c) => scopeCodes.includes(c))
    );
  }

  return allRecords.filter(
    (r) =>
      r.resolvedUnitCodes.includes(unit.code) ||
      r.targetOrgCodes.includes(unit.code)
  );
}

function WorkbenchInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const unitParam = searchParams?.get("unit");
  const actParam = searchParams?.get("act");
  const objParam = searchParams?.get("obj");

  const {
    currentUser,
    records,
    activeSkep,
    setTargetLevel,
    updateLevelAssessment,
    addCapaItem,
    pushToast,
  } = useGovernanceStore();

  const canScoreAssessor = isGovernanceOperator(currentUser?.role);

  const [groupFilter, setGroupFilter] = useState<string>("ALL");
  const [unitSearch, setUnitSearch] = useState<string>("");

  const [selectedUnitCode, setSelectedUnitCode] = useState<string | null>(null);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(
    null
  );
  const [activeEvalLevel, setActiveEvalLevel] = useState<EvaluableLevel>(2);
  const [showOfficialCobit, setShowOfficialCobit] = useState(false);
  const [showUnitTupoksi, setShowUnitTupoksi] = useState(false);

  useEffect(() => {
    if (unitParam) {
      const matchedUnit = activeSkep.units.find(
        (u) => u.code.toUpperCase() === unitParam.toUpperCase()
      );
      if (matchedUnit) {
        setSelectedUnitCode(matchedUnit.code);
        const unitRecs = resolveRecordsForSelectedUnit(
          matchedUnit,
          activeSkep.units,
          records
        );
        if (actParam) {
          const foundAct = unitRecs.find(
            (r) => r.activityId.toLowerCase() === actParam.toLowerCase()
          );
          if (foundAct) setSelectedActivityId(foundAct.activityId);
        } else if (objParam) {
          const foundObj = unitRecs.find(
            (r) => r.objectiveId.toLowerCase() === objParam.toLowerCase()
          );
          if (foundObj) setSelectedActivityId(foundObj.activityId);
        }
        return;
      }
    }

    if (actParam || objParam) {
      const foundRec = records.find((r) =>
        actParam
          ? r.activityId.toLowerCase() === actParam.toLowerCase()
          : r.objectiveId.toLowerCase() === (objParam ?? "").toLowerCase()
      );
      if (foundRec) {
        const ownerCode =
          foundRec.resolvedUnitCodes[0] ?? foundRec.targetOrgCodes[0];
        setSelectedUnitCode(ownerCode);
        setSelectedActivityId(foundRec.activityId);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unitParam, actParam, objParam, activeSkep]);

  const unitCards = useMemo(() => {
    const orderedUnits = [
      ...activeSkep.units.filter((u) => u.unitType !== "DIVISION"),
      ...activeSkep.units.filter((u) => u.unitType === "DIVISION"),
    ];

    return orderedUnits.map((unit) => {
      const unitRecs = resolveRecordsForSelectedUnit(
        unit,
        activeSkep.units,
        records
      );
      const count = unitRecs.length || 1;
      const avgClaim = Number(
        (unitRecs.reduce((s, r) => s + r.claimScore, 0) / count).toFixed(1)
      );
      const avgVerified = Number(
        (unitRecs.reduce((s, r) => s + r.verifiedScore, 0) / count).toFixed(1)
      );
      const objectiveBadges = Array.from(
        new Set(unitRecs.map((r) => r.objectiveId))
      );

      return {
        unit,
        groupKey: getUnitGroupKey(unit),
        records: unitRecs,
        avgClaim,
        avgVerified,
        objectiveBadges,
      };
    });
  }, [activeSkep.units, records]);

  const filteredUnitCards = useMemo(() => {
    return unitCards.filter((card) => {
      const matchGroup =
        groupFilter === "ALL" || card.groupKey === groupFilter;
      const q = unitSearch.trim().toLowerCase();
      const matchQuery =
        !q ||
        card.unit.code.toLowerCase().includes(q) ||
        card.unit.name.toLowerCase().includes(q) ||
        card.objectiveBadges.some((ob) => ob.toLowerCase().includes(q));
      return matchGroup && matchQuery;
    });
  }, [unitCards, groupFilter, unitSearch]);

  const selectedUnit = useMemo(
    () =>
      selectedUnitCode
        ? activeSkep.units.find((u) => u.code === selectedUnitCode) ?? null
        : null,
    [selectedUnitCode, activeSkep.units]
  );

  const unitObjectives = useMemo(() => {
    if (!selectedUnit) return [];
    return resolveRecordsForSelectedUnit(selectedUnit, activeSkep.units, records);
  }, [selectedUnit, activeSkep.units, records]);

  const current = useMemo(() => {
    if (unitObjectives.length === 0) return null;
    if (selectedActivityId) {
      const found = unitObjectives.find(
        (r) => r.activityId === selectedActivityId
      );
      if (found) return found;
    }
    return unitObjectives[0];
  }, [unitObjectives, selectedActivityId]);

  // Default activeEvalLevel to current.headlineEvalLevel when switching objective
  useEffect(() => {
    if (!current) return;
    setActiveEvalLevel(current.headlineEvalLevel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.activityId]);

  // Local slider states synced to current.levelScores[activeEvalLevel]
  const [designScore, setDesignScore] = useState<number>(50);
  const [execScore, setExecScore] = useState<number>(50);
  const [checkedIdx, setCheckedIdx] = useState<number[]>([]);
  const [notes, setNotes] = useState<string>("");

  useEffect(() => {
    if (!current) return;
    const dim = current.levelScores[activeEvalLevel];
    setDesignScore(dim.designScore);
    setExecScore(dim.executionScore);
    setCheckedIdx(dim.checkedEvidenceIdx);
    setNotes(dim.notes);
  }, [current, activeEvalLevel]);

  const handleChooseUnit = (code: string) => {
    setSelectedUnitCode(code);
    setSelectedActivityId(null);
    setShowUnitTupoksi(false);
    router.replace(`/workbench?unit=${code}`, { scroll: false });
  };

  const handleBackToUnitPicker = () => {
    setSelectedUnitCode(null);
    setSelectedActivityId(null);
    router.replace("/workbench", { scroll: false });
  };

  const handleSelectObjective = (rec: AssessmentRecord) => {
    setSelectedActivityId(rec.activityId);
    setActiveEvalLevel(rec.headlineEvalLevel);
    if (selectedUnitCode) {
      router.replace(
        `/workbench?unit=${selectedUnitCode}&act=${rec.activityId}`,
        { scroll: false }
      );
    }
  };

  const toggleEvidence = (idx: number) => {
    if (!canScoreAssessor) return;
    setCheckedIdx((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  // =========================================================================
  // STAGE 1: UNIT KERJA PICKER
  // =========================================================================
  if (!selectedUnit) {
    return (
      <div className="space-y-6">
        {currentUser && !canScoreAssessor && (
          <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 flex flex-wrap items-center justify-between gap-3 text-xs text-indigo-950">
            <div>
              <strong>
                Mode Baca Transparansi ([{currentUser.unitCode}]{" "}
                {currentUser.unitName}):
              </strong>{" "}
              Penetapan skor wawancara dilakukan oleh{" "}
              <strong>{ACTIVE_ORG_PROFILE.governanceUnitCode} ({ACTIVE_ORG_PROFILE.governanceUnitName})</strong>.
            </div>
            <button
              type="button"
              onClick={() => handleChooseUnit(currentUser.unitCode)}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 shrink-0"
            >
              Buka Unit Saya ({currentUser.unitCode}) &rarr;
            </button>
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-soft p-6 sm:p-8 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600">
                <Sparkles className="h-3.5 w-3.5" />
                Langkah 1 dari 2 • Interview Workbench {ACTIVE_ORG_PROFILE.governanceUnitCode} (Level 0–5)
              </span>
              <h1 className="text-2xl font-bold text-slate-900 mt-1">
                Pilih Unit Kerja yang Akan Diwawancarai
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Pilih unit kerja terlebih dahulu untuk menampilkan daftar{" "}
                <strong>Objektif COBIT 2019</strong> beserta evaluasi{" "}
                <strong>Capability Level 0 s.d. Level 5</strong> sesuai Tupoksi{" "}
                <strong>{activeSkep.skepNumber}</strong>.
              </p>
            </div>

            <div className="relative w-full lg:w-80 shrink-0">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={unitSearch}
                onChange={(e) => setUnitSearch(e.target.value)}
                placeholder={`Cari kode unit (${ACTIVE_ORG_PROFILE.governanceUnitCode}, ${ACTIVE_ORG_PROFILE.sampleOpsUnitCode}, ${ACTIVE_ORG_PROFILE.pkiUnitCode})...`}
                className="w-full pl-9 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {DIVISION_FILTER_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setGroupFilter(tab.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                  groupFilter === tab.key
                    ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredUnitCards.length === 0 ? (
          <div className="gov-card">
            <EmptyState
              icon={Building2}
              title="Unit Kerja Tidak Ditemukan"
              description="Tidak ada kode unit, nama departemen, atau objektif COBIT yang cocok dengan pencarian Anda."
              actionLabel="Reset Pencarian Unit"
              onAction={() => {
                setGroupFilter("ALL");
                setUnitSearch("");
              }}
            />
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredUnitCards.map((card) => {
            const isDivision = card.unit.unitType === "DIVISION";
            return (
              <button
                key={card.unit.code}
                type="button"
                onClick={() => handleChooseUnit(card.unit.code)}
                className="text-left bg-white rounded-2xl border border-slate-200/90 hover:border-indigo-500 hover:shadow-md p-5 transition flex flex-col justify-between gap-4 group"
              >
                <div className="space-y-3 w-full">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-slate-900 text-cyan-300">
                        {card.unit.code}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isDivision
                            ? "bg-purple-50 text-purple-700 ring-1 ring-purple-500/20"
                            : "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-500/20"
                        }`}
                      >
                        {isDivision
                          ? `Rekap Divisi (${card.records.length} Proses)`
                          : `${card.records.length} Objektif COBIT`}
                      </span>
                    </div>
                    {card.unit.parentCode && (
                      <span className="text-[11px] font-mono text-slate-400">
                        Induk: {card.unit.parentCode}
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-slate-900 group-hover:text-indigo-700 transition leading-snug">
                      {card.unit.name}
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                      {card.unit.tupoksiItems[0]}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {card.objectiveBadges.map((objCode) => (
                      <span
                        key={objCode}
                        className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-800"
                      >
                        {objCode}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="w-full pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">
                      Klaim: <strong>{card.avgClaim}%</strong>
                    </span>
                    <span className="font-bold text-slate-900">
                      Verifikasi: {card.avgVerified}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 relative overflow-hidden">
                    <div
                      className="absolute inset-y-0 left-0 bg-indigo-200 rounded-full"
                      style={{ width: `${card.avgClaim}%` }}
                    />
                    <div
                      className="absolute inset-y-0 left-0 bg-sky-600 rounded-full"
                      style={{ width: `${card.avgVerified}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-1 text-xs font-bold text-indigo-600">
                    <span>Tampilkan Objektif Unit Ini</span>
                    <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // STAGE 2: UNIT SELECTED -> FULL LEVEL 0–5 MULTI-LEVEL WORKBENCH
  // =========================================================================
  if (!current) {
    return (
      <div className="bg-white p-8 rounded-2xl border border-slate-200 space-y-4">
        <p className="text-sm text-slate-700">
          Belum ada objektif COBIT 2019 yang terpetakan pada unit{" "}
          <strong>
            [{selectedUnit.code}] {selectedUnit.name}
          </strong>
          .
        </p>
        <button
          type="button"
          onClick={handleBackToUnitPicker}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold"
        >
          <ArrowLeft className="h-4 w-4" />
          Pilih Unit Kerja Lain
        </button>
      </div>
    );
  }

  // Live preview of all 4 evaluable levels (2..5) incorporating unsaved slider edits on activeEvalLevel
  const simulatedLevelScores = {
    ...current.levelScores,
    [activeEvalLevel]: {
      designScore,
      executionScore: execScore,
      checkedEvidenceIdx: checkedIdx,
      notes,
    },
  };

  const liveEvalResult = evaluateObjectiveCapability(
    current.objectiveId,
    current.targetLevel,
    ([2, 3, 4, 5] as EvaluableLevel[]).map((lvl) => ({
      activityId: `${current.activityId}.L${lvl}`,
      capabilityLevel: lvl,
      weight: 1,
      respondentClaimScore: current.claimScore,
      designExistenceScore: simulatedLevelScores[lvl].designScore,
      executionScore: simulatedLevelScores[lvl].executionScore,
    }))
  );

  const liveAchievedLevel = liveEvalResult.verifiedCapabilityLevel;
  const activeVerifiedScore = computeVerifiedActivityScore(designScore, execScore);
  const activeVerifiedRating = mapScoreToNPLF(activeVerifiedScore);
  const ratingMeta = getNPLFMeta(activeVerifiedRating);

  // Check if preceding Sequential Gate (activeEvalLevel - 1) is unlocked!
  const prevGatePassed =
    activeEvalLevel === 2
      ? true
      : (liveEvalResult.levelBreakdown.find(
          (b) => b.level === ((activeEvalLevel - 1) as EvaluableLevel)
        )?.verifiedPercentage ?? 0) > 85;

  const rubric = getLevelEvaluationRubric({
    evalLevel: activeEvalLevel,
    objectiveId: current.objectiveId,
    objectiveName: current.objectiveName,
    unitCodeLabel: current.resolvedUnitCodes.join(", "),
    basePrompt: current.translatedPrompt,
    baseStandardText: current.standardText,
    baseEvidenceItems: current.evidenceItems,
  });

  const savedDim = current.levelScores[activeEvalLevel];
  const isDirtyLevel =
    designScore !== savedDim.designScore ||
    execScore !== savedDim.executionScore ||
    notes !== savedDim.notes ||
    checkedIdx.length !== savedDim.checkedEvidenceIdx.length ||
    checkedIdx.some((v, idx) => v !== savedDim.checkedEvidenceIdx[idx]);

  const currentObjIdx = unitObjectives.findIndex(
    (o) => o.activityId === current.activityId
  );
  const prevObjective =
    currentObjIdx > 0 ? unitObjectives[currentObjIdx - 1] : null;
  const nextObjective =
    currentObjIdx >= 0 && currentObjIdx < unitObjectives.length - 1
      ? unitObjectives[currentObjIdx + 1]
      : null;

  const optimismDelta = Number(
    (current.claimScore - activeVerifiedScore).toFixed(1)
  );

  const handleSaveVerification = () => {
    if (!canScoreAssessor) {
      pushToast(
        `Akses Khusus [${ACTIVE_ORG_PROFILE.governanceUnitCode}] ${ACTIVE_ORG_PROFILE.governanceUnitName}`,
        `Penetapan skor verifikasi tata kelola berada penuh di ${ACTIVE_ORG_PROFILE.governanceUnitCode}.`,
        "warning"
      );
      return;
    }

    updateLevelAssessment(current.activityId, activeEvalLevel, {
      designScore,
      executionScore: execScore,
      checkedEvidenceIdx: checkedIdx,
      notes,
    });

    pushToast(
      `Skor Level ${activeEvalLevel} [${selectedUnit.code} • ${current.objectiveId}] Tersimpan (${activeVerifiedScore}% • ${activeVerifiedRating})`,
      `Kapabilitas Resmi Saat Ini: Level ${liveAchievedLevel} (Target Direktorat: Level ${current.targetLevel}).`,
      "success"
    );
  };

  const handleCreateAutoCapa = () => {
    if (!canScoreAssessor) return;

    const targetUnitCode =
      selectedUnit.unitType === "DIVISION"
        ? current.resolvedUnitCodes[0] ?? selectedUnit.code
        : selectedUnit.code;
    const targetUnitObj = activeSkep.units.find(
      (u) => u.code === targetUnitCode
    );

    addCapaItem({
      objectiveId: current.objectiveId,
      activityId: current.activityId,
      functionalScopeId: current.functionalScopeId,
      unitName: targetUnitObj?.name ?? current.resolvedUnitLabel,
      unitCode: targetUnitCode,
      severity: activeVerifiedScore <= 40 ? "CRITICAL" : "HIGH",
      finding:
        notes.trim() ||
        `Skor verifikasi wawancara ${current.objectiveId} (Evaluasi Level ${activeEvalLevel}) pada [${targetUnitCode}] baru mencapai ${activeVerifiedScore}% (Rating ${activeVerifiedRating}), belum melampaui ambang >85% untuk Target Direktorat Level ${current.targetLevel}.`,
      recommendation: `Penuhi bukti Level ${activeEvalLevel}: ${rubric.evidenceItems.join("; ")}`,
      picEmail:
        targetUnitObj?.defaultAccountEmail ??
        `pic.${targetUnitCode.toLowerCase()}@${ACTIVE_ORG_PROFILE.emailDomain}`,
      dueDate: "2027-01-31",
      status: "OPEN",
    });

    pushToast(
      `Tiket CAPA Baru Dibuat untuk [${targetUnitCode}] (${current.objectiveId})`,
      `Ditugaskan ke ${targetUnitObj?.name ?? current.resolvedUnitLabel}.`,
      "info"
    );
  };

  return (
    <div className="space-y-6">
      {currentUser && !canScoreAssessor && (
        <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 flex flex-wrap items-center justify-between gap-3 text-xs text-indigo-950">
          <div>
            <strong>
              Mode Baca Transparansi ([{currentUser.unitCode}]{" "}
              {currentUser.unitName}):
            </strong>{" "}
            Penetapan skor wawancara &amp; Target Direktorat dikunci khusus untuk{" "}
            <strong>{ACTIVE_ORG_PROFILE.governanceUnitCode} ({ACTIVE_ORG_PROFILE.governanceUnitName})</strong>.
          </div>
          <Link
            href="/my-unit"
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 shrink-0"
          >
            Isi Survei di Workspace Unit Saya &rarr;
          </Link>
        </div>
      )}

      {/* ACTIVE UNIT CONTEXT BAR + UNIT OBJECTIVES */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-soft p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleBackToUnitPicker}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Semua Unit
              </button>
              <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-slate-900 text-cyan-300">
                {selectedUnit.code}
              </span>
              <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg">
                {unitObjectives.length} Objektif COBIT 2019 Terpetakan
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 pt-1">
              Wawancara Unit: [{selectedUnit.code}] {selectedUnit.name}
            </h1>
            <p className="text-xs text-slate-500">
              {selectedUnit.skepLampiranRef} • Akun Responden:{" "}
              <span className="font-mono text-indigo-700 font-semibold">
                {selectedUnit.defaultAccountEmail}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
              <Building2 className="h-4 w-4 text-indigo-600 shrink-0" />
              <select
                value={selectedUnit.code}
                onChange={(e) => handleChooseUnit(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer max-w-[230px]"
              >
                {activeSkep.units.map((u) => (
                  <option key={u.code} value={u.code}>
                    [{u.code}] {u.shortName}
                  </option>
                ))}
              </select>
            </div>

            <Link
              href={`/berita-acara?unit=${selectedUnit.code}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
            >
              <FileSignature className="h-3.5 w-3.5" />
              Berita Acara [{selectedUnit.code}]
            </Link>

            <button
              type="button"
              onClick={() => setShowUnitTupoksi((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition"
            >
              <FileText className="h-3.5 w-3.5 text-indigo-600" />
              Tupoksi SKEP ({selectedUnit.tupoksiItems.length})
              {showUnitTupoksi ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {showUnitTupoksi && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Acuan Tugas Pokok dan Fungsi Resmi [{selectedUnit.code}] Sesuai {activeSkep.skepNumber}:
            </p>
            <ol className="space-y-1.5 text-xs text-slate-700 list-decimal pl-5 leading-relaxed">
              {selectedUnit.tupoksiItems.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ol>
          </div>
        )}

        <div className="pt-3 border-t border-slate-100">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
            Langkah 2 — Pilih Objektif COBIT 2019 Milik Unit [{selectedUnit.code}]:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {unitObjectives.map((rec) => {
              const active = rec.activityId === current.activityId;
              const meta = getNPLFMeta(rec.verifiedRating);
              const subOwner = rec.resolvedUnitCodes[0];

              return (
                <button
                  key={rec.activityId}
                  type="button"
                  onClick={() => handleSelectObjective(rec)}
                  className={`text-left p-3.5 rounded-xl border-2 transition flex flex-col justify-between gap-2 ${
                    active
                      ? "border-indigo-600 bg-indigo-50/70 shadow-sm"
                      : "border-slate-200 bg-white hover:border-indigo-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`font-mono text-xs font-extrabold px-2 py-0.5 rounded ${
                          active
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-900 text-white"
                        }`}
                      >
                        {rec.objectiveId}
                      </span>
                      {selectedUnit.unitType === "DIVISION" && (
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-800">
                          {subOwner}
                        </span>
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${meta.badgeClass}`}
                    >
                      Lvl {rec.achievedLevel} • {rec.verifiedScore}% ({rec.verifiedRating})
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 line-clamp-1">
                    {rec.objectiveName}
                  </p>
                  <p className="text-[11px] text-slate-500 line-clamp-1">
                    Klaim Survei: {rec.claimScore}% • Target Direktorat: Lvl{" "}
                    {rec.targetLevel}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* FULL 6-LEVEL (LEVEL 0 TO LEVEL 5) INTERACTIVE SEQUENTIAL CAPABILITY STEPPER + TARGET SETTING */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-soft p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-600 shrink-0" />
              <span className="text-xs font-bold text-slate-900">
                Sequential Capability Gate COBIT 2019 (Level 0 s.d. Level 5) —{" "}
                {current.objectiveId}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Klik kotak <strong>Level 2, 3, 4, atau 5</strong> di bawah untuk menilai bukti pada tiap level kapabilitas •{" "}
              <span className="text-indigo-700 font-medium">
                {current.targetRationale}
              </span>
            </p>
          </div>

          {/* Inline Target Direktorat Control + Link to Design Factors Studio */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs">
              <span className="font-semibold text-amber-900">
                Target Direktorat:
              </span>
              {canScoreAssessor ? (
                <select
                  value={current.targetLevel}
                  onChange={(e) => {
                    const nextTarget = Number(
                      e.target.value
                    ) as TargetCapabilityLevel;
                    setTargetLevel(
                      current.activityId,
                      nextTarget,
                      "ACTIVITY",
                      `Diubah oleh ${ACTIVE_ORG_PROFILE.governanceUnitCode} di Interview Workbench ke Target Level ${nextTarget}`
                    );
                    pushToast(
                      `Target Direktorat ${current.objectiveId} Diubah ke Level ${nextTarget}`,
                      `Berlaku untuk [${current.resolvedUnitCodes.join(", ")}].`,
                      "info"
                    );
                  }}
                  className="bg-white px-2 py-0.5 rounded-md border border-amber-300 font-extrabold text-amber-950 cursor-pointer focus:outline-none"
                >
                  {[1, 2, 3, 4, 5].map((t) => (
                    <option key={t} value={t}>
                      Level {t}
                    </option>
                  ))}
                </select>
              ) : (
                <strong className="text-amber-950">
                  Level {current.targetLevel}
                </strong>
              )}
            </div>

            <Link
              href="/design-factors"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-indigo-600 text-white transition"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Hitung via Design Factors
            </Link>
          </div>
        </div>

        {/* 6 Boxes: Level 0, Level 1, Level 2, Level 3, Level 4, Level 5 */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2.5">
          {COBIT_CAPABILITY_LEVELS.map((meta) => {
            const lvl = meta.level;
            const unlocked = liveAchievedLevel >= lvl;
            const isTarget = current.targetLevel === lvl;
            const isEvaluable = lvl >= 2;
            const isInspecting = isEvaluable && activeEvalLevel === lvl;

            const lvlBreakdown = isEvaluable
              ? liveEvalResult.levelBreakdown.find((b) => b.level === lvl)
              : null;

            return (
              <button
                key={lvl}
                type="button"
                disabled={!isEvaluable}
                onClick={() => {
                  if (isEvaluable) setActiveEvalLevel(lvl as EvaluableLevel);
                }}
                className={`text-left p-3 rounded-xl border-2 transition flex flex-col justify-between gap-1.5 ${
                  isInspecting
                    ? "border-indigo-600 bg-indigo-50/90 ring-2 ring-indigo-500/20 shadow-sm"
                    : unlocked
                    ? "border-emerald-300 bg-emerald-50/50 text-slate-900 hover:border-indigo-400"
                    : "border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-300"
                } ${!isEvaluable ? "cursor-default" : "cursor-pointer"}`}
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <span className="font-mono text-xs font-extrabold text-slate-900">
                    Level {lvl}
                  </span>
                  <div className="flex items-center gap-1">
                    {isTarget && (
                      <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-amber-200 text-amber-950">
                        TARGET
                      </span>
                    )}
                    {unlocked ? (
                      <Unlock className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-slate-800 leading-tight">
                    {meta.name}
                  </p>
                  {lvlBreakdown ? (
                    <p className="text-[11px] font-semibold text-indigo-700 mt-1">
                      Skor: {lvlBreakdown.verifiedPercentage}% (
                      {lvlBreakdown.verifiedRating})
                    </p>
                  ) : (
                    <p className="text-[10px] text-slate-500 mt-1">
                      {meta.shortTag}
                    </p>
                  )}
                </div>

                {isEvaluable && (
                  <span
                    className={`text-[10px] font-bold ${
                      isInspecting ? "text-indigo-700" : "text-slate-400"
                    }`}
                  >
                    {isInspecting ? "● Sedang Dinilai" : "Klik untuk Nilai"}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Sequential Gate Warning when evaluating Level k > 2 before Level k-1 > 85% */}
        {!prevGatePassed && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-950">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>Aturan Gerbang Sekuensial COBIT 2019:</strong> Anda sedang menilai kesiapan{" "}
              <strong>Level {activeEvalLevel}</strong>, namun{" "}
              <strong>Level {activeEvalLevel - 1}</strong> belum mencapai kategori{" "}
              <em>Fully Achieved (&gt;85% • Rating F)</em>. Skor Level{" "}
              {activeEvalLevel} tetap tersimpan sebagai catatan pemetaan, tetapi{" "}
              <strong>Kapabilitas Resmi tetap terkunci di Level {liveAchievedLevel}</strong>{" "}
              sampai Level {activeEvalLevel - 1} lulus &gt;85%.
            </div>
          </div>
        )}
      </div>

      {/* Main Split-Screen Panes for activeEvalLevel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT PANE */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 shadow-soft p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg">
                Panel Kiri • Panduan Uji Level {activeEvalLevel}
              </span>
              <button
                onClick={() => setShowOfficialCobit((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-indigo-700"
              >
                <BookOpen className="h-3.5 w-3.5" />
                {showOfficialCobit
                  ? "Lihat Bahasa Wawancara"
                  : "Lihat Teks Standar COBIT"}
              </button>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-indigo-700 font-bold">
                <span>{rubric.levelTitle}</span>
                <span className="font-mono text-slate-500">
                  {current.activityId}
                </span>
              </div>
              <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                {showOfficialCobit ? rubric.standardText : rubric.promptText}
              </p>
            </div>

            {/* Respondent Baseline Claim Score & Quote */}
            <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-100 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-indigo-950">
                    Unit Kerja ({activeSkep.skepNumber}): [
                    {current.resolvedUnitCodes.join(", ")}]{" "}
                    {current.resolvedUnitLabel}
                  </p>
                  <p className="text-[11px] text-indigo-700">
                    Jangkar Fungsi: {current.functionalScopeId}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-2xl font-bold text-indigo-700">
                    {current.claimScore}%
                  </span>
                  <p className="text-[10px] font-bold uppercase text-indigo-600">
                    Klaim Survei ({current.claimRating})
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-indigo-200/60 flex items-start gap-2 text-xs text-indigo-900 italic">
                <MessageSquareQuote className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" />
                <span>&ldquo;{current.respondentQuote}&rdquo;</span>
              </div>
            </div>

            {/* Physical Evidence Vault (MinIO S3 + SHA-256) */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Berkas Bukti Fisik di MinIO S3 Vault (SHA-256)
              </h3>
              <EvidenceUploaderPanel
                unitCode={current.resolvedUnitCodes[0] ?? selectedUnit.code}
                objectiveId={current.objectiveId}
                activityId={current.activityId}
                evalLevel={activeEvalLevel}
                evidenceCategory={
                  canScoreAssessor ? "INTERVIEW_VERIFIED" : "SURVEY_CLAIM"
                }
                compact={false}
              />
            </div>

            {/* Level-Specific Evidence Checklist */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Checklist Bukti Level {activeEvalLevel} (Evidence Checklist)
                </h3>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                  {checkedIdx.length}/{rubric.evidenceItems.length} Diverifikasi
                </span>
              </div>
              <div className="space-y-2">
                {rubric.evidenceItems.map((ev, i) => {
                  const checked = checkedIdx.includes(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={!canScoreAssessor}
                      onClick={() => toggleEvidence(i)}
                      className={`w-full text-left p-3 rounded-xl border flex items-start gap-3 transition ${
                        checked
                          ? "bg-emerald-50/50 border-emerald-200 text-slate-900"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                      } ${!canScoreAssessor ? "cursor-default" : ""}`}
                    >
                      {checked ? (
                        <CheckSquare className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <span className="text-xs font-medium leading-relaxed">
                        {ev}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {activeEvalLevel === 2 && optimismDelta >= 20 && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>Peringatan Optimism Bias ({optimismDelta}%):</strong> Klaim
                survei unit [{current.resolvedUnitCodes.join(", ")}] lebih tinggi
                daripada bukti faktual yang terverifikasi pada Level 2.
              </div>
            </div>
          )}
        </div>

        {/* RIGHT PANE: GPO 2-Dimension Scorer for activeEvalLevel */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 shadow-soft p-6 space-y-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg">
              <ShieldCheck className="h-3.5 w-3.5" />
              Panel Kanan • Penilaian Level {activeEvalLevel} oleh {ACTIVE_ORG_PROFILE.governanceUnitCode}
            </span>
            <span className="text-[11px] text-slate-400">
              Update: {current.lastUpdated}
            </span>
          </div>

          {canScoreAssessor && (
            <div>
              <p className="text-[11px] font-semibold text-slate-500 mb-2">
                Preset Cepat Skala ISO/IEC 330xx untuk Level {activeEvalLevel}:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p.code}
                    type="button"
                    onClick={() => {
                      setDesignScore(p.design);
                      setExecScore(p.exec);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50 text-xs font-semibold text-slate-700 transition"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Dimension 1 Slider + Direct Numeric Input */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex justify-between items-center gap-2">
              <label htmlFor="wb-design-num" className="text-xs font-bold text-slate-800">
                1. Keberadaan Desain / Standar Level {activeEvalLevel} (Bobot 40%)
              </label>
              <div className="flex items-center gap-1">
                <input
                  id="wb-design-num"
                  type="number"
                  min={0}
                  max={100}
                  disabled={!canScoreAssessor}
                  value={designScore}
                  onChange={(e) =>
                    setDesignScore(Math.max(0, Math.min(100, Number(e.target.value) || 0)))
                  }
                  className="w-16 px-2 py-1 text-right text-xs font-bold text-indigo-700 rounded-lg border border-slate-300 bg-white"
                />
                <span className="text-xs font-bold text-slate-500">%</span>
              </div>
            </div>
            <input
              type="range"
              aria-label="Slider Keberadaan Desain"
              min={0}
              max={100}
              disabled={!canScoreAssessor}
              value={designScore}
              onChange={(e) => setDesignScore(Number(e.target.value))}
              className="w-full gov-slider disabled:opacity-60"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>0% (Belum Ada)</span>
              <span>50% (Parsial / Draf)</span>
              <span>100% (Resmi &amp; Terstandar)</span>
            </div>
          </div>

          {/* Dimension 2 Slider + Direct Numeric Input */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex justify-between items-center gap-2">
              <label htmlFor="wb-exec-num" className="text-xs font-bold text-slate-800">
                2. Konsistensi Bukti Pelaksanaan Level {activeEvalLevel} (Bobot 60%)
              </label>
              <div className="flex items-center gap-1">
                <input
                  id="wb-exec-num"
                  type="number"
                  min={0}
                  max={100}
                  disabled={!canScoreAssessor}
                  value={execScore}
                  onChange={(e) =>
                    setExecScore(Math.max(0, Math.min(100, Number(e.target.value) || 0)))
                  }
                  className="w-16 px-2 py-1 text-right text-xs font-bold text-sky-700 rounded-lg border border-slate-300 bg-white"
                />
                <span className="text-xs font-bold text-slate-500">%</span>
              </div>
            </div>
            <input
              type="range"
              aria-label="Slider Konsistensi Bukti Pelaksanaan"
              min={0}
              max={100}
              disabled={!canScoreAssessor}
              value={execScore}
              onChange={(e) => setExecScore(Number(e.target.value))}
              className="w-full gov-slider disabled:opacity-60"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>0% (Nol Bukti)</span>
              <span>50% (Belum Merata)</span>
              <span>100% (Konsisten Penuh)</span>
            </div>
          </div>

          {/* Live Dark Result Card */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                Skor Verifikasi Level {activeEvalLevel} ({current.objectiveId})
              </p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-bold">{activeVerifiedScore}%</span>
                <span className="text-xs text-indigo-300">
                  Rating {activeVerifiedRating} ({ratingMeta.label})
                </span>
              </div>
            </div>
            <div className="sm:text-right">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-white/15 text-cyan-300 ring-1 ring-white/20">
                Kapabilitas Resmi: Level {liveAchievedLevel} / Target{" "}
                {current.targetLevel}
              </span>
              <p className="text-[11px] text-slate-300 mt-1.5">
                {liveAchievedLevel >= current.targetLevel
                  ? "Target Direktorat Terpenuhi!"
                  : `Butuh >85% (F) bertahap s.d. Level ${current.targetLevel}`}
              </p>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Berita Acara Wawancara Level {activeEvalLevel} — Unit [{selectedUnit.code}]
            </label>
            <textarea
              rows={3}
              disabled={!canScoreAssessor}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={`Catat bukti temuan atau rekomendasi peningkatan pada Level ${activeEvalLevel}...`}
              className="w-full p-3 text-xs rounded-xl border border-slate-200 disabled:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>

          {isDirtyLevel && canScoreAssessor && (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-900 flex items-center justify-between">
              <span>Perubahan skor / catatan pada Level {activeEvalLevel} belum disimpan.</span>
              <span className="font-mono text-[10px] uppercase">Draft</span>
            </div>
          )}

          {canScoreAssessor && (
            <div className="flex flex-wrap items-center gap-2.5 pt-1 print:hidden">
              <button
                type="button"
                onClick={handleSaveVerification}
                className="flex-1 gov-btn-primary"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                Simpan Skor Level {activeEvalLevel} ({current.objectiveId})
              </button>
              <button
                type="button"
                onClick={handleCreateAutoCapa}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[38px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition"
              >
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                + Buat Tiket CAPA
              </button>
            </div>
          )}

          {(prevObjective || nextObjective) && (
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs print:hidden">
              <button
                type="button"
                disabled={!prevObjective}
                onClick={() => prevObjective && handleSelectObjective(prevObjective)}
                className="gov-btn-secondary py-1.5"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                {prevObjective ? prevObjective.objectiveId : "Awal"}
              </button>
              <span className="text-[11px] text-slate-400">
                Objektif {currentObjIdx + 1} dari {unitObjectives.length}
              </span>
              <button
                type="button"
                disabled={!nextObjective}
                onClick={() => nextObjective && handleSelectObjective(nextObjective)}
                className="gov-btn-secondary py-1.5"
              >
                {nextObjective ? nextObjective.objectiveId : "Selesai"}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function InterviewWorkbenchPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-500">
          Memuat Daftar Unit Kerja &amp; Meja Wawancara Level 0–5 COBIT 2019...
        </div>
      }
    >
      <WorkbenchInner />
    </Suspense>
  );
}
