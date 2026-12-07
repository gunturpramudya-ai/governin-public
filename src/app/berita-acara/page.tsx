"use client";

import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  FileCheck2,
  FileSignature,
  Fingerprint,
  Printer,
  Save,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AssessmentRecord, useGovernanceStore } from "@/context/GovernanceStore";
import { isGovernanceOperator } from "@/lib/auth";
import {
  computeVerifiedActivityScore,
  resolveCapaOwnerForSkep,
} from "@/lib/cobit-engine";
import {
  BeritaAcaraCapaSnapshot,
  BeritaAcaraObjectiveItem,
  computeBeritaAcaraSha256,
  formatOfficialBaNumber,
  OfficialBeritaAcaraRecord,
} from "@/lib/berita-acara";
import { OrgUnitNode } from "@/types/cobit";
import { formatBytes, VaultEvidenceItem } from "@/components/evidence/EvidenceUploaderPanel";

function resolveUnitRecords(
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

function BeritaAcaraInner() {
  const searchParams = useSearchParams();
  const unitParam = searchParams?.get("unit");

  const {
    currentUser,
    activeSkep,
    records,
    capaList,
    refreshFromServer,
    pushToast,
  } = useGovernanceStore();

  const isGpo = isGovernanceOperator(currentUser?.role);

  const [selectedUnitCode, setSelectedUnitCode] = useState<string>(ACTIVE_ORG_PROFILE.sampleOpsUnitCode);
  const [interviewDate, setInterviewDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [baNumber, setBaNumber] = useState<string>("");
  const [assessorName, setAssessorName] = useState<string>(
    `Kepala / Lead Assessor ${ACTIVE_ORG_PROFILE.governanceUnitName} (${ACTIVE_ORG_PROFILE.governanceUnitCode})`
  );
  const [respondentPicName, setRespondentPicName] = useState<string>(
    "Head of Cloud Operations & Cyber Security"
  );
  const [respondentPicTitle, setRespondentPicTitle] = useState<string>(
    "Department Head — Cloud Ops & Security (SEC)"
  );
  const [summaryNotes, setSummaryNotes] = useState<string>(
    "Para pihak menyepakati hasil evaluasi kapabilitas proses berbasis COBIT 2019 beserta komitmen pemenuhan tindak lanjut perbaikan (CAPA) sesuai tenggat waktu yang ditetapkan."
  );

  const [savedArchive, setSavedArchive] = useState<OfficialBeritaAcaraRecord[]>(
    []
  );
  const [activeSavedBa, setActiveSavedBa] =
    useState<OfficialBeritaAcaraRecord | null>(null);
  const [livePreviewHash, setLivePreviewHash] = useState<string>("—");
  const [unitVaultFiles, setUnitVaultFiles] = useState<VaultEvidenceItem[]>([]);
  const [saving, setSaving] = useState<boolean>(false);

  // Sync URL ?unit= or non-GPO logged-in user's unit on initial load
  useEffect(() => {
    if (unitParam) {
      const found = activeSkep.units.find(
        (u) => u.code.toUpperCase() === unitParam.toUpperCase()
      );
      if (found) {
        setSelectedUnitCode(found.code);
        return;
      }
    }
    if (currentUser && !isGpo) {
      setSelectedUnitCode(currentUser.unitCode);
    }
  }, [unitParam, currentUser, isGpo, activeSkep.units]);

  const fetchArchive = useCallback(async () => {
    try {
      const res = await fetch("/api/berita-acara", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setSavedArchive(Array.isArray(data.items) ? data.items : []);
      }
    } catch {
      // ignore offline
    }
  }, []);

  useEffect(() => {
    fetchArchive();
  }, [fetchArchive]);

  const targetBaUnit = activeSavedBa ? activeSavedBa.unitCode : selectedUnitCode;
  useEffect(() => {
    if (!targetBaUnit) return;
    fetch(`/api/evidence?unit=${encodeURIComponent(targetBaUnit)}`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => setUnitVaultFiles(Array.isArray(d.items) ? d.items : []))
      .catch(() => setUnitVaultFiles([]));
  }, [targetBaUnit]);

  const selectedUnit = useMemo(
    () =>
      activeSkep.units.find((u) => u.code === selectedUnitCode) ??
      activeSkep.units[0],
    [activeSkep.units, selectedUnitCode]
  );

  // Auto-populate default BA number & respondent PIC title when unit changes
  useEffect(() => {
    if (!selectedUnit) return;
    const seq = savedArchive.length + 1;
    setBaNumber(
      formatOfficialBaNumber(seq, selectedUnit.code, interviewDate)
    );
    setRespondentPicName(`Kepala / Perwakilan ${selectedUnit.shortName}`);
    setRespondentPicTitle(
      `${selectedUnit.name} [${selectedUnit.code}]`
    );
    setActiveSavedBa(null);
  }, [selectedUnit, interviewDate, savedArchive.length]);

  const unitRecords = useMemo(
    () => resolveUnitRecords(selectedUnit, activeSkep.units, records),
    [selectedUnit, activeSkep.units, records]
  );

  const unitCapas = useMemo(() => {
    const childCodes = activeSkep.units
      .filter((u) => u.parentCode === selectedUnit.code)
      .map((u) => u.code);
    const scopeCodes = [selectedUnit.code, ...childCodes];

    return capaList.filter((c) => {
      const resolved = resolveCapaOwnerForSkep(c, activeSkep.units);
      return (
        scopeCodes.includes(resolved.resolvedUnitCode) ||
        scopeCodes.includes(c.unitCode)
      );
    });
  }, [capaList, selectedUnit, activeSkep.units]);

  const liveObjectivesSnapshot: BeritaAcaraObjectiveItem[] = useMemo(() => {
    return unitRecords.map((r) => {
      const l2 = computeVerifiedActivityScore(
        r.levelScores[2].designScore,
        r.levelScores[2].executionScore
      );
      const l3 = computeVerifiedActivityScore(
        r.levelScores[3].designScore,
        r.levelScores[3].executionScore
      );
      const l4 = computeVerifiedActivityScore(
        r.levelScores[4].designScore,
        r.levelScores[4].executionScore
      );
      const l5 = computeVerifiedActivityScore(
        r.levelScores[5].designScore,
        r.levelScores[5].executionScore
      );

      return {
        objectiveId: r.objectiveId,
        activityId: r.activityId,
        domain: r.domain,
        objectiveName: r.objectiveName,
        claimScore: r.claimScore,
        verifiedScore: r.verifiedScore,
        verifiedRating: r.verifiedRating,
        achievedLevel: r.achievedLevel,
        targetLevel: r.targetLevel,
        level2Pct: l2,
        level3Pct: l3,
        level4Pct: l4,
        level5Pct: l5,
        checkedEvidences: r.checkedEvidenceIdx
          .map((idx) => r.evidenceItems[idx])
          .filter(Boolean),
        interviewNotes: r.interviewNotes || "",
      };
    });
  }, [unitRecords]);

  const liveCapaSnapshot: BeritaAcaraCapaSnapshot[] = useMemo(() => {
    return unitCapas.map((c) => ({
      id: c.id,
      objectiveId: c.objectiveId,
      severity: c.severity,
      finding: c.finding,
      recommendation: c.recommendation,
      dueDate: c.dueDate,
      status: c.status,
    }));
  }, [unitCapas]);

  const avgClaim = useMemo(() => {
    const n = liveObjectivesSnapshot.length || 1;
    return Number(
      (
        liveObjectivesSnapshot.reduce((s, o) => s + o.claimScore, 0) / n
      ).toFixed(1)
    );
  }, [liveObjectivesSnapshot]);

  const avgVerified = useMemo(() => {
    const n = liveObjectivesSnapshot.length || 1;
    return Number(
      (
        liveObjectivesSnapshot.reduce((s, o) => s + o.verifiedScore, 0) / n
      ).toFixed(1)
    );
  }, [liveObjectivesSnapshot]);

  // Compute live SHA-256 preview hash
  useEffect(() => {
    let active = true;
    computeBeritaAcaraSha256({
      baNumber: baNumber || "DRAFT",
      skepNumber: activeSkep.skepNumber,
      unitCode: selectedUnit.code,
      assessorEmail: currentUser?.email || ACTIVE_ORG_PROFILE.accounts[0]?.email || `grc@${ACTIVE_ORG_PROFILE.emailDomain}`,
      interviewDate,
      avgClaimScore: avgClaim,
      avgVerifiedScore: avgVerified,
      objectives: liveObjectivesSnapshot,
    }).then((hash) => {
      if (active) setLivePreviewHash(hash);
    });
    return () => {
      active = false;
    };
  }, [
    baNumber,
    activeSkep.skepNumber,
    selectedUnit.code,
    currentUser?.email,
    interviewDate,
    avgClaim,
    avgVerified,
    liveObjectivesSnapshot,
  ]);

  const handleIssueBeritaAcara = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isGpo) {
      pushToast(
        `Khusus Otoritas ${ACTIVE_ORG_PROFILE.governanceUnitCode}`,
        `Hanya akun [${ACTIVE_ORG_PROFILE.governanceUnitCode}] ${ACTIVE_ORG_PROFILE.governanceUnitName} yang dapat menerbitkan Berita Acara baru.`,
        "warning"
      );
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/berita-acara", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baNumber,
          skepNumber: activeSkep.skepNumber,
          unitCode: selectedUnit.code,
          unitName: selectedUnit.name,
          assessorName,
          respondentPicName,
          respondentPicTitle,
          interviewDate,
          summaryNotes,
          avgClaimScore: avgClaim,
          avgVerifiedScore: avgVerified,
          objectives: liveObjectivesSnapshot,
          capas: liveCapaSnapshot,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        pushToast(
          "Gagal Menyimpan Berita Acara",
          data.message || "Periksa kelengkapan formulir.",
          "warning"
        );
        return;
      }

      setActiveSavedBa(data.item);
      await fetchArchive();
      await refreshFromServer(true);
      pushToast(
        `Berita Acara Resmi Diterbitkan (${data.item.baNumber})`,
        "Snapshot rapor kapabilitas & segel SHA-256 telah tersimpan permanen di PostgreSQL.",
        "success"
      );
    } catch {
      pushToast(
        "Gangguan Jaringan / Database",
        "Gagal menghubungi server PostgreSQL.",
        "warning"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCounterSign = async (ba: OfficialBeritaAcaraRecord) => {
    try {
      const res = await fetch("/api/berita-acara", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: ba.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        pushToast(
          "Tidak Dapat Menandatangani",
          data.message || "Gunakan akun unit terkait.",
          "warning"
        );
        return;
      }

      setActiveSavedBa(data.item);
      await fetchArchive();
      pushToast(
        `Persetujuan Unit [${ba.unitCode}] Berhasil Disahkan!`,
        `Ditandatangani secara elektronik oleh ${data.item.unitSignedByEmail}.`,
        "success"
      );
    } catch {
      pushToast("Gagal Menyimpan Tanda Tangan Unit", undefined, "warning");
    }
  };

  // Displayed Document Data (either a loaded archived snapshot OR live draft)
  const docBaNumber = activeSavedBa ? activeSavedBa.baNumber : baNumber;
  const docSkep = activeSavedBa ? activeSavedBa.skepNumber : activeSkep.skepNumber;
  const docUnitCode = activeSavedBa ? activeSavedBa.unitCode : selectedUnit.code;
  const docUnitName = activeSavedBa ? activeSavedBa.unitName : selectedUnit.name;
  const docDate = activeSavedBa ? activeSavedBa.interviewDate : interviewDate;
  const docAssessor = activeSavedBa ? activeSavedBa.assessorName : assessorName;
  const docAssessorEmail = activeSavedBa
    ? activeSavedBa.assessorEmail
    : ACTIVE_ORG_PROFILE.accounts[0]?.email || `grc@${ACTIVE_ORG_PROFILE.emailDomain}`;
  const docPicName = activeSavedBa
    ? activeSavedBa.respondentPicName
    : respondentPicName;
  const docPicTitle = activeSavedBa
    ? activeSavedBa.respondentPicTitle
    : respondentPicTitle;
  const docNotes = activeSavedBa
    ? activeSavedBa.summaryNotes || ""
    : summaryNotes;
  const docObjectives = activeSavedBa
    ? activeSavedBa.snapshotJson.objectives
    : liveObjectivesSnapshot;
  const docCapas = activeSavedBa
    ? activeSavedBa.snapshotJson.capas
    : liveCapaSnapshot;
  const docAvgClaim = activeSavedBa ? activeSavedBa.avgClaimScore : avgClaim;
  const docAvgVerified = activeSavedBa
    ? activeSavedBa.avgVerifiedScore
    : avgVerified;
  const docHash = activeSavedBa
    ? activeSavedBa.integritySha256
    : livePreviewHash;
  const docUnitSigned = activeSavedBa ? activeSavedBa.tteSignedByUnit : false;
  const docUnitSignerEmail = activeSavedBa?.unitSignedByEmail;

  const formattedIndoDate = useMemo(() => {
    const d = new Date(docDate);
    if (Number.isNaN(d.getTime())) return docDate;
    return d.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }, [docDate]);

  return (
    <div className="space-y-7">
      {/* Top Studio Controls (Hidden when printing PDF!) */}
      <div className="print:hidden space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-lg">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="max-w-3xl space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-cyan-300 text-xs font-semibold ring-1 ring-white/15">
                <FileSignature className="h-3.5 w-3.5" />
                Generator Dokumen Formal &amp; Segel Integritas {ACTIVE_ORG_PROFILE.pkiSealAuthorityLabel}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Berita Acara Resmi Asesmen &amp; Rapor Kapabilitas COBIT 2019
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Susun, terbitkan ke database PostgreSQL, mintakan persetujuan elektronik (<em>counter-sign</em>) kepala unit kerja, dan cetak dokumen <strong>Berita Acara A4</strong> bersegel hash kriptografis <code>SHA-256</code>.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => typeof window !== "undefined" && window.print()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold shadow-md transition"
              >
                <Printer className="h-4 w-4" />
                Cetak / Simpan PDF Resmi (A4)
              </button>
            </div>
          </div>
        </div>

        {/* Form Builder + Archive Selector */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left 7 Cols: Generator Configuration Form */}
          <form
            onSubmit={handleIssueBeritaAcara}
            className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-soft p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  Parameter Penerbitan Berita Acara Baru
                </h2>
              </div>
              {activeSavedBa && (
                <button
                  type="button"
                  onClick={() => setActiveSavedBa(null)}
                  className="text-xs font-bold text-indigo-600 hover:underline"
                >
                  Kembali ke Mode Draf Live
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Unit Kerja yang Diwawancarai
                </label>
                <select
                  value={selectedUnitCode}
                  onChange={(e) => setSelectedUnitCode(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-900"
                >
                  {activeSkep.units.map((u) => (
                    <option key={u.code} value={u.code}>
                      [{u.code}] {u.shortName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tanggal Pelaksanaan Asesmen
                </label>
                <input
                  type="date"
                  value={interviewDate}
                  onChange={(e) => setInterviewDate(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nomor Resmi Berita Acara
                </label>
                <input
                  type="text"
                  value={baNumber}
                  onChange={(e) => setBaNumber(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-mono font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Asesor {ACTIVE_ORG_PROFILE.governanceUnitCode} (Pihak Pertama)
                </label>
                <input
                  type="text"
                  value={assessorName}
                  onChange={(e) => setAssessorName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Pejabat / PIC Unit [{selectedUnit.code}] (Pihak Kedua)
                </label>
                <input
                  type="text"
                  value={respondentPicName}
                  onChange={(e) => setRespondentPicName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Jabatan Pihak Kedua
                </label>
                <input
                  type="text"
                  value={respondentPicTitle}
                  onChange={(e) => setRespondentPicTitle(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-bold text-slate-700 mb-1">
                Kesimpulan / Catatan Kesepakatan Berita Acara
              </label>
              <textarea
                rows={2}
                value={summaryNotes}
                onChange={(e) => setSummaryNotes(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200"
              />
            </div>

            {isGpo && (
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold shadow-sm transition"
                >
                  <Save className="h-4 w-4" />
                  {saving
                    ? "Menerbitkan ke PostgreSQL..."
                    : "Terbitkan & Kunci Snapshot Berita Acara"}
                </button>
              </div>
            )}
          </form>

          {/* Right 5 Cols: Saved Official Berita Acara Archive in PostgreSQL */}
          <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-soft p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  Arsip Berita Acara Resmi di PostgreSQL ({savedArchive.length})
                </h2>
              </div>
            </div>

            {savedArchive.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-4">
                Belum ada Berita Acara yang diterbitkan. Login sebagai {ACTIVE_ORG_PROFILE.governanceUnitCode} lalu klik{" "}
                <strong>Terbitkan &amp; Kunci Snapshot Berita Acara</strong> untuk menyimpan dokumen pertama.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {savedArchive.map((item) => {
                  const isViewing = activeSavedBa?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`p-3.5 rounded-xl border transition space-y-2 ${
                        isViewing
                          ? "border-indigo-600 bg-indigo-50/70"
                          : "border-slate-200 hover:border-indigo-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-indigo-700">
                          {item.baNumber}
                        </span>
                        <span className="font-mono text-[10px] font-extrabold px-2 py-0.5 rounded bg-slate-900 text-cyan-300">
                          {item.unitCode}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-900">
                        {item.unitName} • Skor: {item.avgVerifiedScore}%
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            item.tteSignedByUnit
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {item.tteSignedByUnit
                            ? "Disetujui Kedua Pihak (TTE Lengkap)"
                            : "Menunggu Tanda Tangan Unit"}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setActiveSavedBa(item)}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-indigo-600"
                          >
                            Buka Dokumen
                          </button>
                          {!item.tteSignedByUnit && (
                            <button
                              type="button"
                              onClick={() => handleCounterSign(item)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700"
                            >
                              Tanda Tangani Unit
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* FORMAL A4 PRINTABLE DOCUMENT SHEET (BERITA ACARA ASESMEN ENTERPRISE)      */}
      {/* ===================================================================== */}
      <article
        id="printable-berita-acara"
        className="bg-white rounded-2xl print:rounded-none border border-slate-300 print:border-0 shadow-lg print:shadow-none p-8 sm:p-12 print:p-6 max-w-5xl mx-auto text-slate-900 space-y-6"
      >
        {/* Official Corporate Letterhead / Kop Berita Acara */}
        <header className="border-b-4 border-double border-slate-900 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-extrabold tracking-widest uppercase text-slate-600">
              {ACTIVE_ORG_PROFILE.orgLegalName.toUpperCase()}
            </p>
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight uppercase text-slate-900">
              {ACTIVE_ORG_PROFILE.directorateName.toUpperCase()}
            </h2>
            <p className="text-xs text-slate-600">
              {ACTIVE_ORG_PROFILE.governanceUnitName} ({ACTIVE_ORG_PROFILE.governanceUnitCode}) • Dasar Struktur:{" "}
              <strong>{docSkep}</strong>
            </p>
          </div>

          <div className="sm:text-right border sm:border-slate-800 px-4 py-2.5 rounded-lg print:rounded-none bg-slate-50">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Nomor Dokumen Resmi
            </p>
            <p className="font-mono text-xs sm:text-sm font-extrabold text-slate-900 mt-0.5">
              {docBaNumber}
            </p>
            <p className="text-[10px] font-semibold text-indigo-700 mt-0.5">
              {activeSavedBa ? "STATUS: DITERBITKAN RESMI" : "STATUS: PRATINJAU DRAF"}
            </p>
          </div>
        </header>

        {/* Document Title */}
        <div className="text-center space-y-1 pt-1">
          <h3 className="text-base sm:text-lg font-extrabold uppercase underline decoration-2 underline-offset-4">
            BERITA ACARA ASESMEN &amp; RAPOR KAPABILITAS TATA KELOLA TI
          </h3>
          <p className="text-xs font-semibold text-slate-700">
            Berbasis Kerangka Kerja COBIT 2019 &amp; Standar Evaluasi ISO/IEC 330xx
          </p>
        </div>

        {/* Opening Legal Clause */}
        <p className="text-xs sm:text-sm leading-relaxed text-justify">
          Pada hari <strong>{formattedIndoDate}</strong>, bertempat di lingkungan{" "}
          <strong>{ACTIVE_ORG_PROFILE.directorateName} {ACTIVE_ORG_PROFILE.orgLegalName}</strong>, telah dilaksanakan sesi wawancara verifikasi bukti dan evaluasi tingkat kapabilitas proses tata kelola teknologi informasi oleh{" "}
          <strong>[{ACTIVE_ORG_PROFILE.governanceUnitCode}] {ACTIVE_ORG_PROFILE.governanceUnitName}</strong> selaku Pihak Pertama terhadap{" "}
          <strong>
            [{docUnitCode}] {docUnitName}
          </strong>{" "}
          selaku Pihak Kedua, mengacu pada rincian Tugas Pokok dan Fungsi{" "}
          <strong>{docSkep}</strong> dengan hasil sebagai berikut:
        </p>

        {/* Section I: Summary Metrics */}
        <section className="space-y-2.5">
          <h4 className="text-xs font-extrabold uppercase tracking-wider bg-slate-900 text-white px-3 py-1.5">
            I. Ringkasan Eksekutif Pencapaian Kapabilitas Unit [{docUnitCode}]
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 border border-slate-300">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">
                Unit Kerja Terperiksa
              </span>
              <strong className="text-sm">[{docUnitCode}]</strong>
              <span className="block text-[11px] text-slate-600 truncate">
                {docUnitName}
              </span>
            </div>
            <div className="p-3 border border-slate-300">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">
                Jumlah Objektif Diuji
              </span>
              <strong className="text-sm">
                {docObjectives.length} Objektif COBIT
              </strong>
              <span className="block text-[11px] text-slate-600">
                Skala Level 0 s.d. Level 5
              </span>
            </div>
            <div className="p-3 border border-slate-300">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">
                Rata-Rata Klaim Survei
              </span>
              <strong className="text-sm text-indigo-700">{docAvgClaim}%</strong>
              <span className="block text-[11px] text-slate-600">
                Pra-Wawancara Mandiri
              </span>
            </div>
            <div className="p-3 border border-slate-300">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">
                Rata-Rata Skor Verifikasi {ACTIVE_ORG_PROFILE.governanceUnitCode}
              </span>
              <strong className="text-sm text-emerald-700">
                {docAvgVerified}%
              </strong>
              <span className="block text-[11px] text-slate-600">
                40% SOP + 60% Bukti Nyata
              </span>
            </div>
          </div>
        </section>

        {/* Section II: Detailed COBIT 2019 Multi-Level Capability Scorecard */}
        <section className="space-y-2.5">
          <h4 className="text-xs font-extrabold uppercase tracking-wider bg-slate-900 text-white px-3 py-1.5">
            II. Rincian Rapor Kapabilitas Objektif COBIT 2019 (Level 0 s.d. Level 5)
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-slate-400 text-xs">
              <thead>
                <tr className="bg-slate-100 text-[11px] font-bold">
                  <th className="border border-slate-400 p-2 text-left">
                    Objektif &amp; Nama Proses
                  </th>
                  <th className="border border-slate-400 p-2 text-center">
                    Klaim
                  </th>
                  <th className="border border-slate-400 p-2 text-center">
                    Skor L2 / L3 / L4 / L5
                  </th>
                  <th className="border border-slate-400 p-2 text-center">
                    Verifikasi Aktif
                  </th>
                  <th className="border border-slate-400 p-2 text-center">
                    Level Tercapai
                  </th>
                  <th className="border border-slate-400 p-2 text-center">
                    Target Direktorat
                  </th>
                  <th className="border border-slate-400 p-2 text-center">
                    Status Gate
                  </th>
                </tr>
              </thead>
              <tbody>
                {docObjectives.map((obj) => {
                  const passed = obj.achievedLevel >= obj.targetLevel;
                  return (
                    <tr key={obj.activityId}>
                      <td className="border border-slate-400 p-2">
                        <strong className="font-mono">{obj.objectiveId}</strong>{" "}
                        — {obj.objectiveName}
                        {obj.checkedEvidences.length > 0 && (
                          <p className="text-[10px] text-slate-600 mt-1">
                            <em>Bukti Terverifikasi:</em>{" "}
                            {obj.checkedEvidences.join("; ")}
                          </p>
                        )}
                        {obj.interviewNotes && (
                          <p className="text-[10px] text-indigo-800 mt-0.5">
                            <em>Catatan {ACTIVE_ORG_PROFILE.governanceUnitCode}:</em> {obj.interviewNotes}
                          </p>
                        )}
                      </td>
                      <td className="border border-slate-400 p-2 text-center font-medium">
                        {obj.claimScore}%
                      </td>
                      <td className="border border-slate-400 p-2 text-center font-mono text-[11px]">
                        {obj.level2Pct}% | {obj.level3Pct}% | {obj.level4Pct}% |{" "}
                        {obj.level5Pct}%
                      </td>
                      <td className="border border-slate-400 p-2 text-center font-bold">
                        {obj.verifiedScore}% ({obj.verifiedRating})
                      </td>
                      <td className="border border-slate-400 p-2 text-center font-extrabold">
                        Level {obj.achievedLevel}
                      </td>
                      <td className="border border-slate-400 p-2 text-center font-bold">
                        Level {obj.targetLevel}
                      </td>
                      <td className="border border-slate-400 p-2 text-center font-bold">
                        {passed ? "TERCAPAI" : `GAP -${obj.targetLevel - obj.achievedLevel} LVL`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section III: CAPA Commitments */}
        <section className="space-y-2.5">
          <h4 className="text-xs font-extrabold uppercase tracking-wider bg-slate-900 text-white px-3 py-1.5">
            III. Daftar Komitmen Tindak Lanjut Perbaikan (CAPA) &amp; Tenggat Waktu
          </h4>
          {docCapas.length === 0 ? (
            <p className="text-xs p-3 border border-slate-300 italic">
              Tidak terdapat temuan CAPA terbuka pada unit [{docUnitCode}] saat Berita Acara ini diterbitkan.
            </p>
          ) : (
            <table className="w-full border-collapse border border-slate-400 text-xs">
              <thead>
                <tr className="bg-slate-100 text-[11px] font-bold">
                  <th className="border border-slate-400 p-2 text-left">
                    No. Tiket
                  </th>
                  <th className="border border-slate-400 p-2 text-left">
                    Objektif
                  </th>
                  <th className="border border-slate-400 p-2 text-left">
                    Temuan &amp; Rekomendasi Tindak Lanjut
                  </th>
                  <th className="border border-slate-400 p-2 text-center">
                    Batas Waktu
                  </th>
                  <th className="border border-slate-400 p-2 text-center">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {docCapas.map((c) => (
                  <tr key={c.id}>
                    <td className="border border-slate-400 p-2 font-mono font-bold">
                      {c.id}
                    </td>
                    <td className="border border-slate-400 p-2 font-bold">
                      {c.objectiveId} ({c.severity})
                    </td>
                    <td className="border border-slate-400 p-2">
                      <p className="font-semibold">{c.finding}</p>
                      <p className="text-[11px] text-slate-700 mt-0.5">
                        <strong>Tindak Lanjut:</strong> {c.recommendation}
                      </p>
                    </td>
                    <td className="border border-slate-400 p-2 text-center whitespace-nowrap">
                      {c.dueDate}
                    </td>
                    <td className="border border-slate-400 p-2 text-center font-bold">
                      {c.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* Section III-B: Physical Evidence Vault Files & SHA-256 Fingerprints */}
        <section className="space-y-2.5">
          <h4 className="text-xs font-extrabold uppercase tracking-wider bg-slate-900 text-white px-3 py-1.5">
            IV. Lampiran Berkas Bukti Fisik di MinIO S3 Vault &amp; Sidik Jari SHA-256 ({unitVaultFiles.length} Berkas)
          </h4>
          {unitVaultFiles.length === 0 ? (
            <p className="text-xs p-3 border border-slate-300 italic">
              Belum ada berkas bukti fisik (PDF/Gambar) yang diunggah pada unit [{docUnitCode}] di MinIO S3 Vault.
            </p>
          ) : (
            <table className="w-full border-collapse border border-slate-400 text-xs">
              <thead>
                <tr className="bg-slate-100 text-[11px] font-bold">
                  <th className="border border-slate-400 p-2 text-left">
                    Nama Berkas Bukti
                  </th>
                  <th className="border border-slate-400 p-2 text-center">
                    Objektif
                  </th>
                  <th className="border border-slate-400 p-2 text-left">
                    Hash Kriptografis SHA-256 &amp; Lokasi S3
                  </th>
                  <th className="border border-slate-400 p-2 text-center">
                    Status {ACTIVE_ORG_PROFILE.governanceUnitCode}
                  </th>
                </tr>
              </thead>
              <tbody>
                {unitVaultFiles.map((vf) => (
                  <tr key={vf.id}>
                    <td className="border border-slate-400 p-2">
                      <p className="font-semibold">{vf.originalName}</p>
                      <p className="text-[10px] text-slate-600">
                        {formatBytes(vf.sizeBytes)} • Oleh: {vf.uploadedByUnit}
                      </p>
                    </td>
                    <td className="border border-slate-400 p-2 text-center font-mono font-bold">
                      {vf.objectiveId}
                    </td>
                    <td className="border border-slate-400 p-2 font-mono text-[10px] break-all">
                      <strong>SHA-256:</strong> {vf.sha256Hash}
                      <span className="block text-slate-500">
                        Bucket: {vf.bucketName}/{vf.objectKey}
                      </span>
                    </td>
                    <td className="border border-slate-400 p-2 text-center font-bold">
                      {vf.verifiedByGpo ? `SAH ${ACTIVE_ORG_PROFILE.governanceUnitCode}` : "TERUNGGAH"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* Section V: Closing Notes & Dual Signature Block + PKI SHA-256 Seal */}
        <section className="space-y-4 pt-2 break-inside-avoid">
          <div className="p-3.5 border border-slate-300 bg-slate-50 text-xs leading-relaxed">
            <strong>Kesimpulan &amp; Kesepakatan Bersama:</strong> {docNotes}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 text-xs">
            {/* Party 1: GPO */}
            <div className="border border-slate-400 p-4 flex flex-col justify-between min-h-[165px]">
              <div>
                <p className="font-bold uppercase text-slate-600 text-[10px]">
                  PIHAK PERTAMA — EVALUATOR TATA KELOLA
                </p>
                <p className="font-extrabold text-slate-900 mt-0.5">
                  [{ACTIVE_ORG_PROFILE.governanceUnitCode}] {ACTIVE_ORG_PROFILE.governanceUnitName}
                </p>
              </div>

              <div className="my-3 p-2.5 rounded bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-[11px] text-emerald-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  Ditandatangani Elektronik via {ACTIVE_ORG_PROFILE.pkiSealAuthorityLabel} •{" "}
                  <code className="font-mono">{docAssessorEmail}</code>
                </span>
              </div>

              <div>
                <p className="font-extrabold underline">{docAssessor}</p>
                <p className="text-[11px] text-slate-600">
                  {ACTIVE_ORG_PROFILE.governanceUnitName}
                </p>
              </div>
            </div>

            {/* Party 2: Assessed Unit */}
            <div className="border border-slate-400 p-4 flex flex-col justify-between min-h-[165px]">
              <div>
                <p className="font-bold uppercase text-slate-600 text-[10px]">
                  PIHAK KEDUA — UNIT KERJA PEMILIK PROSES
                </p>
                <p className="font-extrabold text-slate-900 mt-0.5">
                  [{docUnitCode}] {docUnitName}
                </p>
              </div>

              {docUnitSigned ? (
                <div className="my-3 p-2.5 rounded bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-[11px] text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>
                    Telah Disetujui &amp; Ditandatangani Elektronik oleh{" "}
                    <code className="font-mono">
                      {docUnitSignerEmail || docUnitCode}
                    </code>
                  </span>
                </div>
              ) : (
                <div className="my-3 p-2.5 rounded bg-slate-50 border border-dashed border-slate-300 text-[11px] text-slate-500 text-center">
                  Menunggu Tanda Tangan Persetujuan Pihak Kedua / Tanda Tangan Basah
                </div>
              )}

              <div>
                <p className="font-extrabold underline">{docPicName}</p>
                <p className="text-[11px] text-slate-600">{docPicTitle}</p>
              </div>
            </div>
          </div>

          {/* Cryptographic SHA-256 Document Integrity Footer */}
          <div className="p-3 border border-slate-800 bg-slate-900 text-white print:bg-slate-100 print:text-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] font-mono">
            <div className="flex items-center gap-2">
              <Fingerprint className="h-4 w-4 text-cyan-400 print:text-slate-800 shrink-0" />
              <span>
                SEGEL INTEGRITAS SHA-256 (PKI SHA-256 VERIFIABLE):{" "}
                <strong>{docHash}</strong>
              </span>
            </div>
            <span className="shrink-0">GOVERNIN v4.0 • {ACTIVE_ORG_PROFILE.orgShortName.toUpperCase()}</span>
          </div>
        </section>
      </article>
    </div>
  );
}

export default function BeritaAcaraPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-slate-500">
          Memuat Generator Berita Acara Resmi...
        </div>
      }
    >
      <BeritaAcaraInner />
    </Suspense>
  );
}
