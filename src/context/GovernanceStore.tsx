"use client";

import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import type { QuestionBankItem } from "@/lib/question-bank";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AuthSessionUser } from "@/lib/auth";
import {
  FUNCTIONAL_SCOPES_SEED,
  GUIDED_QUESTIONS_SEED,
  GuidedQuestionSeed,
  INITIAL_CAPA_SEED,
  INITIAL_SKEP_VERSIONS,
} from "@/lib/seed-data";
import {
  computeVerifiedActivityScore,
  evaluateObjectiveCapability,
  mapScoreToNPLF,
  resolveUnitsByFunctionalScope,
} from "@/lib/cobit-engine";
import {
  computeDesignFactorRecommendations,
  DEFAULT_ENTERPRISE_DESIGN_FACTORS,
  DESIGN_FACTOR_PRESETS,
} from "@/lib/design-factors";
import {
  AchievedCapabilityLevel,
  CapaItem,
  CapaStatusType,
  DesignFactorsInput,
  EvaluableLevel,
  FunctionalScopeItem,
  LevelDimensionState,
  LevelSummary,
  MultiLevelScoreMap,
  NPLFRating,
  ObjectiveTargetRecommendation,
  OrgStructureVersionSpec,
  OrgUnitNode,
  TargetCapabilityLevel,
} from "@/types/cobit";

interface RawAssessmentState extends GuidedQuestionSeed {
  targetLevel: TargetCapabilityLevel;
  targetRationale: string;
  claimScore: number;
  respondentEvidenceUrl?: string;
  levelScores: MultiLevelScoreMap;
  lastUpdated: string;
}

export interface AssessmentRecord extends RawAssessmentState {
  headlineEvalLevel: EvaluableLevel;
  designScore: number;
  executionScore: number;
  verifiedScore: number;
  claimRating: NPLFRating;
  verifiedRating: NPLFRating;
  achievedLevel: AchievedCapabilityLevel;
  levelBreakdown: LevelSummary[];
  checkedEvidenceIdx: number[];
  interviewNotes: string;
  resolvedUnitLabel: string;
  resolvedUnitCodes: string[];
  wasRemappedBySkep: boolean;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: "success" | "warning" | "info";
}

interface GovernanceStoreValue {
  currentUser: AuthSessionUser | null;
  dbConnected: boolean;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  auditCount: number;
  baCount: number;
  evidenceCount: number;
  refreshAuthSession: () => Promise<void>;
  refreshFromServer: (silent?: boolean) => Promise<void>;
  logoutSession: () => Promise<void>;
  skepVersions: OrgStructureVersionSpec[];
  activeSkepId: string;
  activeSkep: OrgStructureVersionSpec;
  functionalScopes: FunctionalScopeItem[];
  designFactors: DesignFactorsInput;
  recommendations: ObjectiveTargetRecommendation[];
  records: AssessmentRecord[];
  capaList: CapaItem[];
  toasts: ToastMessage[];
  setActiveSkepId: (id: string) => void;
  cloneNewSkepVersion: (
    skepNumber: string,
    title: string,
    effectiveDate: string
  ) => void;
  upsertUnitInActiveSkep: (unit: OrgUnitNode) => void;
  deleteUnitFromActiveSkep: (unitCode: string) => void;
  toggleFunctionalMandate: (unitCode: string, functionalScopeId: string) => void;
  updateDesignFactors: (patch: Partial<DesignFactorsInput>) => void;
  applyDesignFactorPreset: (presetKey: string) => void;
  applyRecommendedTargets: (mode: "STRATEGIC_FULL" | "YEAR1_INTERIM") => void;
  setTargetLevel: (
    identifier: string,
    level: TargetCapabilityLevel,
    scope: "OBJECTIVE" | "ACTIVITY",
    rationale?: string
  ) => void;
  updateLevelAssessment: (
    activityId: string,
    evalLevel: EvaluableLevel,
    patch: Partial<LevelDimensionState>
  ) => void;
  submitUnitSurveyBatch: (
    items: Array<{
      activityId: string;
      claimScore: number;
      evidenceUrl?: string;
    }>,
    magicToken?: string
  ) => Promise<void>;
  updateAssessment: (
    activityId: string,
    patch: Partial<{
      claimScore: number;
      designScore: number;
      executionScore: number;
      checkedEvidenceIdx: number[];
      interviewNotes: string;
    }>
  ) => void;
  addCapaItem: (item: Omit<CapaItem, "id">) => void;
  updateCapaStatus: (
    id: string,
    status: CapaStatusType,
    waiverPatch?: {
      waiverReason?: string;
      waiverApprovedBy?: string;
      caDigitalSigned?: boolean;
    }
  ) => void;
  pushToast: (
    title: string,
    description?: string,
    tone?: "success" | "warning" | "info"
  ) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => void;
}

function buildInitialMultiLevelScores(q: GuidedQuestionSeed): MultiLevelScoreMap {
  if (q.capabilityLevel === 3) {
    const v3 = computeVerifiedActivityScore(
      q.sampleDesignScore,
      q.sampleExecutionScore
    );
    return {
      2: {
        designScore: 94,
        executionScore: 90,
        checkedEvidenceIdx: [0, 1, 2],
        notes: "Prosedur dasar unit & kepatuhan operasional telah berjalan baku.",
      },
      3: {
        designScore: q.sampleDesignScore,
        executionScore: q.sampleExecutionScore,
        checkedEvidenceIdx: v3 > 80 ? [0, 1, 2] : [0, 1],
        notes: "",
      },
      4: {
        designScore: 68,
        executionScore: 55,
        checkedEvidenceIdx: [0],
        notes: "Pemantauan SLA/ketersediaan aktif, metrik prediktif sedang disempurnakan.",
      },
      5: {
        designScore: 42,
        executionScore: 30,
        checkedEvidenceIdx: [],
        notes: "",
      },
    };
  }

  const v2 = computeVerifiedActivityScore(
    q.sampleDesignScore,
    q.sampleExecutionScore
  );
  return {
    2: {
      designScore: q.sampleDesignScore,
      executionScore: q.sampleExecutionScore,
      checkedEvidenceIdx: v2 > 80 ? [0, 1, 2] : v2 > 50 ? [0, 1] : [0],
      notes: "",
    },
    3: {
      designScore: Math.max(15, Math.round(q.sampleDesignScore * 0.55)),
      executionScore: Math.max(10, Math.round(q.sampleExecutionScore * 0.45)),
      checkedEvidenceIdx: [],
      notes: "",
    },
    4: {
      designScore: 15,
      executionScore: 10,
      checkedEvidenceIdx: [],
      notes: "",
    },
    5: {
      designScore: 5,
      executionScore: 5,
      checkedEvidenceIdx: [],
      notes: "",
    },
  };
}

function buildInitialRawRecords(): RawAssessmentState[] {
  return GUIDED_QUESTIONS_SEED.map((q) => ({
    ...q,
    targetLevel: q.targetLevel,
    targetRationale:
      q.targetLevel >= 3
        ? "Target Prioritas Regulasi Ketat (DF5 Threat & DF6 Kepatuhan PKI/WebTrust / UU PDP / ISO 27001)"
        : "Target Baseline Tahun Pertama Direktorat Digital Business (Fondasi Managed Level 2)",
    claimScore: q.sampleClaimScore,
    levelScores: buildInitialMultiLevelScores(q),
    lastUpdated: "2026-12-03",
  }));
}

const GovernanceContext = createContext<GovernanceStoreValue | null>(null);

export function GovernanceProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthSessionUser | null>(null);
  const [dbConnected, setDbConnected] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [auditCount, setAuditCount] = useState<number>(0);
  const [baCount, setBaCount] = useState<number>(0);
  const [evidenceCount, setEvidenceCount] = useState<number>(0);

  const [skepVersions, setSkepVersions] = useState<OrgStructureVersionSpec[]>(
    () => INITIAL_SKEP_VERSIONS
  );
  const [activeSkepId, setActiveSkepIdState] = useState<string>(
    INITIAL_SKEP_VERSIONS[0].id
  );
  const [designFactors, setDesignFactors] = useState<DesignFactorsInput>(
    () => DEFAULT_ENTERPRISE_DESIGN_FACTORS
  );
  const [customQuestions, setCustomQuestions] = useState<QuestionBankItem[]>([]);
  const [rawRecords, setRawRecords] = useState<RawAssessmentState[]>(() =>
    buildInitialRawRecords()
  );
  const [capaList, setCapaList] = useState<CapaItem[]>(() => INITIAL_CAPA_SEED);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const mutationInFlightRef = useRef<boolean>(false);

  const pushToast = useCallback(
    (
      title: string,
      description?: string,
      tone: "success" | "warning" | "info" = "success"
    ) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, title, description, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshAuthSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data.user ?? null);
      }
    } catch {
      // ignore during SSR/build
    }
  }, []);

  const refreshFromServer = useCallback(
    async (silent = true) => {
      if (mutationInFlightRef.current) return;
      if (!silent) setIsSyncing(true);

      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        if (!res.ok) {
          setDbConnected(false);
          if (!silent) setIsSyncing(false);
          return;
        }

        const data = await res.json();
        if (!data.dbConnected) {
          setDbConnected(false);
          if (!silent) setIsSyncing(false);
          return;
        }

        setDbConnected(true);
        setLastSyncedAt(data.syncedAt ?? new Date().toISOString());
        if (typeof data.auditCount === "number") setAuditCount(data.auditCount);
        if (typeof data.baCount === "number") setBaCount(data.baCount);
        if (typeof data.evidenceCount === "number") setEvidenceCount(data.evidenceCount);

        const cqList: QuestionBankItem[] = Array.isArray(data.customQuestions)
          ? (data.customQuestions as QuestionBankItem[])
          : [];
        setCustomQuestions(cqList);

        const cqMap = new Map<string, QuestionBankItem>(
          cqList.map((cq) => [cq.activityId, cq])
        );

        const mergedSeeds: GuidedQuestionSeed[] = [
          ...GUIDED_QUESTIONS_SEED.map((sq) => {
            const ov = cqMap.get(sq.activityId);
            return ov ? { ...sq, ...ov } : sq;
          }),
          ...cqList.filter(
            (cq) => !GUIDED_QUESTIONS_SEED.some((sq) => sq.activityId === cq.activityId)
          ),
        ];

        if (Array.isArray(data.activities) && data.activities.length > 0) {
          const dbActMap = new Map<string, Record<string, unknown>>(
            data.activities.map((a: Record<string, unknown>) => [
              String(a.activityId),
              a,
            ])
          );
          setRawRecords(
            mergedSeeds.map((seedQ) => {
              const row = dbActMap.get(seedQ.activityId);
              if (!row) {
                return {
                  ...seedQ,
                  targetLevel: seedQ.targetLevel,
                  targetRationale: `Baseline ${ACTIVE_ORG_PROFILE.primaryCharterNumber}`,
                  claimScore: seedQ.sampleClaimScore,
                  levelScores: buildInitialMultiLevelScores(seedQ),
                  lastUpdated: "2026-12-03",
                };
              }
              return {
                ...seedQ,
                targetLevel: (Number(row.targetLevel) ||
                  seedQ.targetLevel) as TargetCapabilityLevel,
                targetRationale: String(
                  row.targetRationale || `Baseline ${ACTIVE_ORG_PROFILE.primaryCharterNumber}`
                ),
                claimScore: Number(row.claimScore ?? seedQ.sampleClaimScore),
                respondentEvidenceUrl: row.respondentEvidenceUrl
                  ? String(row.respondentEvidenceUrl)
                  : undefined,
                levelScores: (row.levelScoresJson as MultiLevelScoreMap) ??
                  buildInitialMultiLevelScores(seedQ),
                lastUpdated: row.updatedAt
                  ? String(row.updatedAt).slice(0, 10)
                  : "2026-12-03",
              };
            })
          );
        }

        if (Array.isArray(data.capas) && data.capas.length > 0) {
          setCapaList(
            data.capas.map((c: Record<string, unknown>) => ({
              id: String(c.id),
              objectiveId: String(c.objectiveId),
              activityId: String(c.activityId),
              functionalScopeId: String(c.functionalScopeId),
              unitName: String(c.unitName),
              unitCode: String(c.unitCode),
              severity: (c.severity as CapaItem["severity"]) || "HIGH",
              finding: String(c.finding),
              recommendation: String(c.recommendation),
              picEmail: String(c.picEmail),
              dueDate: String(c.dueDate),
              status: (c.status as CapaStatusType) || "OPEN",
              waiverReason: c.waiverReason ? String(c.waiverReason) : undefined,
              waiverApprovedBy: c.waiverApprovedBy
                ? String(c.waiverApprovedBy)
                : undefined,
              caDigitalSigned: Boolean(c.caDigitalSigned),
            }))
          );
        }

        if (Array.isArray(data.skeps) && data.skeps.length > 0) {
          setSkepVersions(data.skeps as OrgStructureVersionSpec[]);
          if (data.activeSkepId) {
            setActiveSkepIdState(String(data.activeSkepId));
          }
        }

        if (data.designFactors) {
          setDesignFactors(data.designFactors as DesignFactorsInput);
        }

        if (!silent) {
          pushToast(
            "Sinkronisasi PostgreSQL Berhasil",
            "Data terbaru seluruh departemen berhasil dimuat dari server.",
            "info"
          );
        }
      } catch {
        setDbConnected(false);
      } finally {
        if (!silent) setIsSyncing(false);
      }
    },
    [pushToast]
  );

  const postSyncMutation = useCallback(
    async (payload: Record<string, unknown>) => {
      mutationInFlightRef.current = true;
      setIsSyncing(true);
      try {
        const res = await fetch("/api/state/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const json = await res.json();
          setDbConnected(true);
          setLastSyncedAt(json.syncedAt ?? new Date().toISOString());
          setAuditCount((c) => c + 1);
        }
      } catch {
        setDbConnected(false);
      } finally {
        mutationInFlightRef.current = false;
        setIsSyncing(false);
      }
    },
    []
  );

  const logoutSession = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    setCurrentUser(null);
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  };

  // Initial load + multi-user live polling every 15s & on tab focus
  useEffect(() => {
    refreshAuthSession();
    refreshFromServer(true);

    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        refreshFromServer(true);
      }
    }, 15000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        refreshFromServer(true);
      }
    };
    window.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      window.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [refreshAuthSession, refreshFromServer]);

  const activeSkep = useMemo(
    () =>
      skepVersions.find((s) => s.id === activeSkepId) ?? skepVersions[0],
    [skepVersions, activeSkepId]
  );

  const records: AssessmentRecord[] = useMemo(() => {
    const cqMap = new Map<string, QuestionBankItem>(
      customQuestions.map((cq) => [cq.activityId, cq])
    );

    const extraFromBank: RawAssessmentState[] = customQuestions
      .filter((cq) => !rawRecords.some((rr) => rr.activityId === cq.activityId))
      .map((cq) => ({
        ...cq,
        targetLevel: cq.targetLevel,
        targetRationale: `Ditambahkan melalui Editor Bank Pertanyaan COBIT 2019`,
        claimScore: cq.sampleClaimScore,
        levelScores: buildInitialMultiLevelScores(cq),
        lastUpdated: new Date().toISOString().slice(0, 10),
      }));

    const combinedRaw = [
      ...rawRecords.map((rr) => {
        const ov = cqMap.get(rr.activityId);
        return ov ? { ...rr, ...ov } : rr;
      }),
      ...extraFromBank,
    ];

    return combinedRaw.map((r) => {
      const levels: EvaluableLevel[] = [2, 3, 4, 5];
      const evalInputs = levels.map((lvl) => ({
        activityId: `${r.activityId}.L${lvl}`,
        capabilityLevel: lvl,
        weight: 1,
        respondentClaimScore:
          lvl === 2
            ? r.claimScore
            : Math.max(10, Math.round(r.claimScore * (1 - (lvl - 2) * 0.18))),
        designExistenceScore: r.levelScores[lvl].designScore,
        executionScore: r.levelScores[lvl].executionScore,
      }));

      const capEval = evaluateObjectiveCapability(
        r.objectiveId,
        r.targetLevel,
        evalInputs
      );

      const achievedLevel = capEval.verifiedCapabilityLevel;
      const headlineEvalLevel = Math.max(
        2,
        Math.min(5, Math.min(r.targetLevel, achievedLevel + 1))
      ) as EvaluableLevel;

      const activeDim = r.levelScores[headlineEvalLevel];
      const verifiedScore = computeVerifiedActivityScore(
        activeDim.designScore,
        activeDim.executionScore
      );

      const holders = resolveUnitsByFunctionalScope(
        r.functionalScopeId,
        activeSkep.units
      );

      const resolvedUnitCodes =
        holders.length > 0 ? holders.map((h) => h.code) : r.targetOrgCodes;
      const resolvedUnitLabel =
        holders.length > 0
          ? holders.map((h) => h.shortName).join(" & ")
          : r.respondentRoleLabel;
      const wasRemappedBySkep = resolvedUnitCodes[0] !== r.targetOrgCodes[0];

      return {
        ...r,
        headlineEvalLevel,
        designScore: activeDim.designScore,
        executionScore: activeDim.executionScore,
        verifiedScore,
        claimRating: mapScoreToNPLF(r.claimScore),
        verifiedRating: mapScoreToNPLF(verifiedScore),
        achievedLevel,
        levelBreakdown: capEval.levelBreakdown,
        checkedEvidenceIdx: activeDim.checkedEvidenceIdx,
        interviewNotes: activeDim.notes,
        resolvedUnitLabel,
        resolvedUnitCodes,
        wasRemappedBySkep,
      };
    });
  }, [rawRecords, customQuestions, activeSkep]);

  const recommendations: ObjectiveTargetRecommendation[] = useMemo(() => {
    const uniqueMap = new Map<
      string,
      {
        objectiveId: string;
        domain: AssessmentRecord["domain"];
        objectiveName: string;
        unitCodes: Set<string>;
      }
    >();

    for (const rec of records) {
      const existing = uniqueMap.get(rec.objectiveId);
      if (existing) {
        rec.resolvedUnitCodes.forEach((c) => existing.unitCodes.add(c));
      } else {
        uniqueMap.set(rec.objectiveId, {
          objectiveId: rec.objectiveId,
          domain: rec.domain,
          objectiveName: rec.objectiveName,
          unitCodes: new Set(rec.resolvedUnitCodes),
        });
      }
    }

    const catalogList = Array.from(uniqueMap.values()).map((u) => ({
      objectiveId: u.objectiveId,
      domain: u.domain,
      objectiveName: u.objectiveName,
      unitCodes: Array.from(u.unitCodes),
    }));

    return computeDesignFactorRecommendations(designFactors, catalogList);
  }, [designFactors, records]);

  const syncSkepsToDb = (
    nextVersions: OrgStructureVersionSpec[],
    nextActiveId: string
  ) => {
    void postSyncMutation({
      action: "SYNC_SKEP_VERSIONS",
      skepVersions: nextVersions,
      activeSkepId: nextActiveId,
    });
  };

  const setActiveSkepId = (id: string) => {
    const target = skepVersions.find((s) => s.id === id);
    setActiveSkepIdState(id);
    syncSkepsToDb(skepVersions, id);
    if (target) {
      pushToast(
        `Struktur Aktif: ${target.skepNumber}`,
        "Tersimpan di PostgreSQL & aktif untuk seluruh pengguna.",
        "info"
      );
    }
  };

  const cloneNewSkepVersion = (
    skepNumber: string,
    title: string,
    effectiveDate: string
  ) => {
    const id = `skep-${Date.now()}`;
    const clonedUnits: OrgUnitNode[] = activeSkep.units.map((u) => ({
      ...u,
      tupoksiItems: [...u.tupoksiItems],
      functionalScopeIds: [...u.functionalScopeIds],
    }));

    const newVersion: OrgStructureVersionSpec = {
      id,
      skepNumber,
      title,
      effectiveDate,
      status: "DRAFT_SIMULATION",
      units: clonedUnits,
    };

    const nextVersions = [...skepVersions, newVersion];
    setSkepVersions(nextVersions);
    setActiveSkepIdState(id);
    syncSkepsToDb(nextVersions, id);
    pushToast(
      `Versi ${skepNumber} Disimpan ke PostgreSQL`,
      "Anda dapat menyesuaikan unit dan butir tupoksi SKEP baru.",
      "success"
    );
  };

  const upsertUnitInActiveSkep = (unit: OrgUnitNode) => {
    const nextVersions = skepVersions.map((ver) => {
      if (ver.id !== activeSkep.id) return ver;
      const exists = ver.units.some((u) => u.code === unit.code);
      const nextUnits = exists
        ? ver.units.map((u) => (u.code === unit.code ? unit : u))
        : [...ver.units, unit];
      return { ...ver, units: nextUnits };
    });
    setSkepVersions(nextVersions);
    syncSkepsToDb(nextVersions, activeSkep.id);
  };

  const deleteUnitFromActiveSkep = (unitCode: string) => {
    const nextVersions = skepVersions.map((ver) => {
      if (ver.id !== activeSkep.id) return ver;
      return {
        ...ver,
        units: ver.units.filter((u) => u.code !== unitCode),
      };
    });
    setSkepVersions(nextVersions);
    syncSkepsToDb(nextVersions, activeSkep.id);
  };

  const toggleFunctionalMandate = (
    unitCode: string,
    functionalScopeId: string
  ) => {
    const nextVersions = skepVersions.map((ver) => {
      if (ver.id !== activeSkep.id) return ver;
      return {
        ...ver,
        units: ver.units.map((u) => {
          if (u.code !== unitCode) return u;
          const has = u.functionalScopeIds.includes(functionalScopeId);
          return {
            ...u,
            functionalScopeIds: has
              ? u.functionalScopeIds.filter((f) => f !== functionalScopeId)
              : [...u.functionalScopeIds, functionalScopeId],
          };
        }),
      };
    });
    setSkepVersions(nextVersions);
    syncSkepsToDb(nextVersions, activeSkep.id);
  };

  const updateDesignFactors = (patch: Partial<DesignFactorsInput>) => {
    const nextDf = { ...designFactors, ...patch };
    setDesignFactors(nextDf);
    void postSyncMutation({
      action: "UPDATE_DESIGN_FACTORS",
      designFactors: nextDf,
      targetUpdates: [],
    });
  };

  const applyDesignFactorPreset = (presetKey: string) => {
    const preset = DESIGN_FACTOR_PRESETS[presetKey];
    if (!preset) return;
    setDesignFactors(preset.values);
    void postSyncMutation({
      action: "UPDATE_DESIGN_FACTORS",
      designFactors: preset.values,
      targetUpdates: [],
    });
    pushToast(`Profil Design Factors Tersimpan`, preset.label, "info");
  };

  const applyRecommendedTargets = (mode: "STRATEGIC_FULL" | "YEAR1_INTERIM") => {
    const recMap = new Map(recommendations.map((r) => [r.objectiveId, r]));
    const targetUpdates: Array<{
      objectiveId: string;
      targetLevel: TargetCapabilityLevel;
      targetRationale: string;
    }> = [];

    recommendations.forEach((rec) => {
      const nextLvl =
        mode === "STRATEGIC_FULL"
          ? rec.recommendedStrategicTarget
          : rec.recommendedInterimTarget;
      targetUpdates.push({
        objectiveId: rec.objectiveId,
        targetLevel: nextLvl,
        targetRationale:
          mode === "STRATEGIC_FULL"
            ? `Hasil Kalkulasi COBIT 2019 Design Factors (Skor Kepentingan +${rec.relativeImportance} • ${rec.primaryDrivers[0]})`
            : `Target Bertahap Tahun 1 berbasis Design Factors (Skor +${rec.relativeImportance}, Strategis Lvl ${rec.recommendedStrategicTarget})`,
      });
    });

    setRawRecords((prev) =>
      prev.map((item) => {
        const rec = recMap.get(item.objectiveId);
        if (!rec) return item;
        const nextLvl =
          mode === "STRATEGIC_FULL"
            ? rec.recommendedStrategicTarget
            : rec.recommendedInterimTarget;
        return {
          ...item,
          targetLevel: nextLvl,
          targetRationale:
            mode === "STRATEGIC_FULL"
              ? `Hasil Kalkulasi COBIT 2019 Design Factors (Skor Kepentingan +${rec.relativeImportance} • ${rec.primaryDrivers[0]})`
              : `Target Bertahap Tahun 1 berbasis Design Factors (Skor +${rec.relativeImportance}, Strategis Lvl ${rec.recommendedStrategicTarget})`,
          lastUpdated: new Date().toISOString().slice(0, 10),
        };
      })
    );

    void postSyncMutation({
      action: "UPDATE_DESIGN_FACTORS",
      designFactors,
      targetUpdates,
    });

    pushToast(
      mode === "STRATEGIC_FULL"
        ? "Target Strategis (Lvl 1–5) Disimpan ke PostgreSQL!"
        : "Target Bertahap Tahun 1 Disimpan ke PostgreSQL!",
      "Seluruh pengguna departemen kini melihat Target Direktorat terbaru.",
      "success"
    );
  };

  const setTargetLevel: GovernanceStoreValue["setTargetLevel"] = (
    identifier,
    level,
    scope,
    rationale
  ) => {
    const finalRationale =
      rationale?.trim() ||
      `Ditetapkan manual oleh ${ACTIVE_ORG_PROFILE.governanceUnitCode} pada Target Capability Level ${level}`;

    setRawRecords((prev) =>
      prev.map((item) => {
        const match =
          scope === "OBJECTIVE"
            ? item.objectiveId === identifier
            : item.activityId === identifier;
        if (!match) return item;
        return {
          ...item,
          targetLevel: level,
          targetRationale: finalRationale,
          lastUpdated: new Date().toISOString().slice(0, 10),
        };
      })
    );

    void postSyncMutation({
      action: "SET_TARGET_LEVEL",
      identifier,
      level,
      scope,
      rationale: finalRationale,
    });
  };

  const updateLevelAssessment: GovernanceStoreValue["updateLevelAssessment"] = (
    activityId,
    evalLevel,
    patch
  ) => {
    setRawRecords((prev) =>
      prev.map((item) => {
        if (item.activityId !== activityId) return item;
        const curLvl = item.levelScores[evalLevel];
        return {
          ...item,
          levelScores: {
            ...item.levelScores,
            [evalLevel]: {
              ...curLvl,
              ...patch,
            },
          },
          lastUpdated: new Date().toISOString().slice(0, 10),
        };
      })
    );

    void postSyncMutation({
      action: "SAVE_LEVEL_VERIFICATION",
      activityId,
      evalLevel,
      patch,
    });
  };

  const submitUnitSurveyBatch: GovernanceStoreValue["submitUnitSurveyBatch"] =
    async (items, magicToken) => {
      if (items.length === 0) return;
      const itemMap = new Map(items.map((i) => [i.activityId, i]));

      setRawRecords((prev) =>
        prev.map((rec) => {
          const upd = itemMap.get(rec.activityId);
          if (!upd) return rec;
          return {
            ...rec,
            claimScore: upd.claimScore,
            respondentEvidenceUrl:
              upd.evidenceUrl ?? rec.respondentEvidenceUrl,
            lastUpdated: new Date().toISOString().slice(0, 10),
          };
        })
      );

      await postSyncMutation({
        action: magicToken ? "SUBMIT_MAGIC_SURVEY" : "SUBMIT_UNIT_SURVEY",
        items,
        magicToken,
      });
    };

  const updateAssessment: GovernanceStoreValue["updateAssessment"] = (
    activityId,
    patch
  ) => {
    setRawRecords((prev) =>
      prev.map((item) => {
        if (item.activityId !== activityId) return item;
        const nextClaim = patch.claimScore ?? item.claimScore;
        const nextLevelScores = { ...item.levelScores };
        if (
          patch.designScore !== undefined ||
          patch.executionScore !== undefined ||
          patch.checkedEvidenceIdx !== undefined ||
          patch.interviewNotes !== undefined
        ) {
          const cur2 = nextLevelScores[2];
          nextLevelScores[2] = {
            designScore: patch.designScore ?? cur2.designScore,
            executionScore: patch.executionScore ?? cur2.executionScore,
            checkedEvidenceIdx:
              patch.checkedEvidenceIdx ?? cur2.checkedEvidenceIdx,
            notes: patch.interviewNotes ?? cur2.notes,
          };
        }
        return {
          ...item,
          claimScore: nextClaim,
          levelScores: nextLevelScores,
          lastUpdated: new Date().toISOString().slice(0, 10),
        };
      })
    );

    if (patch.claimScore !== undefined) {
      void postSyncMutation({
        action: "SUBMIT_UNIT_SURVEY",
        items: [{ activityId, claimScore: patch.claimScore }],
      });
    }
  };

  const addCapaItem: GovernanceStoreValue["addCapaItem"] = (item) => {
    const nextNum = String(capaList.length + 1).padStart(2, "0");
    const newItem: CapaItem = {
      ...item,
      id: `CAPA-2026-${nextNum}`,
    };
    setCapaList((prev) => [newItem, ...prev]);

    void postSyncMutation({
      action: "CREATE_CAPA",
      item: newItem,
    });
  };

  const updateCapaStatus: GovernanceStoreValue["updateCapaStatus"] = (
    id,
    status,
    waiverPatch
  ) => {
    setCapaList((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status, ...waiverPatch } : c))
    );

    void postSyncMutation({
      action: "UPDATE_CAPA_STATUS",
      id,
      status,
      waiverPatch,
    });
  };

  const resetDemoData = () => {
    setRawRecords(buildInitialRawRecords());
    setCapaList(INITIAL_CAPA_SEED);
    setSkepVersions(INITIAL_SKEP_VERSIONS);
    setActiveSkepIdState(INITIAL_SKEP_VERSIONS[0].id);
    setDesignFactors(DEFAULT_ENTERPRISE_DESIGN_FACTORS);

    void postSyncMutation({
      action: "RESET_BASELINE",
    });

    pushToast(
      `Database Direset ke Baseline ${ACTIVE_ORG_PROFILE.primaryCharterNumber}`,
      "Data operasional direset; seluruh riwayat AuditLog tetap tersimpan abadi (Append-Only).",
      "info"
    );
  };

  const value = useMemo(
    () => ({
      currentUser,
      dbConnected,
      isSyncing,
      lastSyncedAt,
      auditCount,
      baCount,
      evidenceCount,
      refreshAuthSession,
      refreshFromServer,
      logoutSession,
      skepVersions,
      activeSkepId,
      activeSkep,
      functionalScopes: FUNCTIONAL_SCOPES_SEED,
      designFactors,
      recommendations,
      records,
      capaList,
      customQuestions,
      toasts,
      setActiveSkepId,
      cloneNewSkepVersion,
      upsertUnitInActiveSkep,
      deleteUnitFromActiveSkep,
      toggleFunctionalMandate,
      updateDesignFactors,
      applyDesignFactorPreset,
      applyRecommendedTargets,
      setTargetLevel,
      updateLevelAssessment,
      submitUnitSurveyBatch,
      updateAssessment,
      addCapaItem,
      updateCapaStatus,
      pushToast,
      dismissToast,
      resetDemoData,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      currentUser,
      dbConnected,
      isSyncing,
      lastSyncedAt,
      auditCount,
      baCount,
      evidenceCount,
      skepVersions,
      activeSkepId,
      activeSkep,
      designFactors,
      recommendations,
      records,
      capaList,
      customQuestions,
      toasts,
    ]
  );

  return (
    <GovernanceContext.Provider value={value}>
      {children}
    </GovernanceContext.Provider>
  );
}

export function useGovernanceStore() {
  const ctx = useContext(GovernanceContext);
  if (!ctx) {
    throw new Error("useGovernanceStore must be used inside GovernanceProvider");
  }
  return ctx;
}
