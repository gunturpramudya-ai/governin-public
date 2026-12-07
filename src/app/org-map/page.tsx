"use client";

import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpenText,
  Building2,
  CheckSquare,
  GitBranch,
  Mail,
  Network,
  Plus,
  Search,
  Shield,
  Square,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { useGovernanceStore } from "@/context/GovernanceStore";
import { isGovernanceOperator } from "@/lib/auth";
import { OrgUnitNode, ThreeLinesRoleType, UnitType } from "@/types/cobit";

function getRoleBadge(role: ThreeLinesRoleType, isPki: boolean, isQaTesting = false) {
  if (isQaTesting) {
    return {
      text: "1st Line • Pengujian Solusi & UAT",
      cls: "bg-sky-50 text-sky-800 ring-1 ring-sky-600/20",
    };
  }
  if (isPki) {
    return {
      text: ACTIVE_ORG_PROFILE.pkiBadgeLabel,
      cls: "bg-amber-50 text-amber-800 ring-1 ring-amber-600/25",
    };
  }
  switch (role) {
    case "GOVERNING_BODY":
      return {
        text: "Governing Body (EDM)",
        cls: "bg-purple-50 text-purple-800 ring-1 ring-purple-600/25",
      };
    case "INDEPENDENT_ADVISOR":
      return {
        text: "Advisory • Group of SMEs",
        cls: "bg-slate-100 text-slate-700 ring-1 ring-slate-400/30",
      };
    case "SECOND_LINE_OPERATOR":
      return {
        text: "2nd Line • Penanggung Jawab Governance",
        cls: "bg-indigo-600 text-white shadow-sm",
      };
    case "SECOND_LINE_VERIFIER":
      return {
        text: "2nd Line • Arsitektur & Perencanaan",
        cls: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/25",
      };
    default:
      return {
        text: "1st Line • Unit Operasional",
        cls: "bg-sky-50 text-sky-800 ring-1 ring-sky-600/20",
      };
  }
}

export default function OrganizationMapPage() {
  const {
    currentUser,
    skepVersions,
    activeSkep,
    setActiveSkepId,
    cloneNewSkepVersion,
    upsertUnitInActiveSkep,
    deleteUnitFromActiveSkep,
    toggleFunctionalMandate,
    functionalScopes,
    records,
    pushToast,
  } = useGovernanceStore();

  const isAdminGov = isGovernanceOperator(currentUser?.role);

  const [viewTab, setViewTab] = useState<"diagram" | "lampiran2">("diagram");
  const [selectedCode, setSelectedCode] = useState<string>(ACTIVE_ORG_PROFILE.governanceUnitCode);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [studioMode, setStudioMode] = useState(false);

  // Optional Admin Modals (for future SKEP changes next month)
  const [showCloneModal, setShowCloneModal] = useState(false);
  const [newSkepNo, setNewSkepNo] = useState("SK-DIR/015/I/2027");
  const [newSkepTitle, setNewSkepTitle] = useState(
    "Penyesuaian Struktur Direktorat Digital Business"
  );
  const [newSkepDate, setNewSkepDate] = useState("2027-01-02");

  const [showAddUnitModal, setShowAddUnitModal] = useState(false);
  const [addCode, setAddCode] = useState("");
  const [addName, setAddName] = useState("");
  const [addParent, setAddParent] = useState(ACTIVE_ORG_PROFILE.defaultDivisionCode);
  const [addType, setAddType] = useState<UnitType>("DEPARTMENT");
  const [addRole, setAddRole] = useState<ThreeLinesRoleType>("FIRST_LINE");
  const [addTupoksiRaw, setAddTupoksiRaw] = useState("");

  const selectedUnit =
    activeSkep.units.find((u) => u.code === selectedCode) ??
    activeSkep.units.find((u) => u.code === ACTIVE_ORG_PROFILE.governanceUnitCode) ??
    activeSkep.units[0];

  useEffect(() => {
    if (!activeSkep.units.some((u) => u.code === selectedCode)) {
      setSelectedCode(activeSkep.units[0]?.code ?? ACTIVE_ORG_PROFILE.directorateUnitCode);
    }
  }, [activeSkep, selectedCode]);

  const directorate = activeSkep.units.find((u) => u.unitType === "DIRECTORATE");
  const advisoryGroups = activeSkep.units.filter(
    (u) => u.unitType === "ADVISORY_GROUP"
  );
  const divisions = activeSkep.units.filter((u) => u.unitType === "DIVISION");

  const childUnitsOfSelected = useMemo(
    () => activeSkep.units.filter((u) => u.parentCode === selectedUnit.code),
    [activeSkep.units, selectedUnit.code]
  );

  const mappedQuestions = records.filter((r) =>
    selectedUnit.functionalScopeIds.includes(r.functionalScopeId)
  );

  const totalTupoksiCount = useMemo(
    () =>
      activeSkep.units
        .filter((u) => u.unitType === "DEPARTMENT" || u.unitType === "AGILE_TRIBE")
        .reduce((sum, u) => sum + u.tupoksiItems.length, 0),
    [activeSkep.units]
  );

  const handleCreateClone = (e: React.FormEvent) => {
    e.preventDefault();
    cloneNewSkepVersion(newSkepNo.trim(), newSkepTitle.trim(), newSkepDate);
    setShowCloneModal(false);
    setStudioMode(true);
  };

  const handleAddUnit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = addCode
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_]/g, "_");
    if (!cleanCode || !addName.trim()) return;

    const parsedItems = addTupoksiRaw
      .split("\n")
      .map((line) => line.replace(/^\d+[.)\s-]+/, "").trim())
      .filter(Boolean);

    const newUnit: OrgUnitNode = {
      code: cleanCode,
      name: addName.trim(),
      shortName: addName.trim(),
      unitType: addType,
      threeLinesRole: addRole,
      parentCode: addType === "DIVISION" ? ACTIVE_ORG_PROFILE.directorateUnitCode : addParent,
      skepLampiranRef: `Versi ${activeSkep.skepNumber}`,
      tupoksiItems:
        parsedItems.length > 0
          ? parsedItems
          : ["Belum ada rincian butir tupoksi yang dimasukkan."],
      riskHighlight: "Unit hasil pembaruan struktur SKEP.",
      functionalScopeIds: [],
      defaultAccountEmail: `${cleanCode.toLowerCase().replace("dept_", "")}@${ACTIVE_ORG_PROFILE.emailDomain}`,
      lineageNote: `Ditambahkan pada ${activeSkep.skepNumber}`,
    };

    upsertUnitInActiveSkep(newUnit);
    setSelectedCode(cleanCode);
    setShowAddUnitModal(false);
    setAddCode("");
    setAddName("");
    setAddTupoksiRaw("");
    pushToast(`Unit ${newUnit.name} Ditambahkan ke ${activeSkep.skepNumber}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            {ACTIVE_ORG_PROFILE.orgLegalName.toUpperCase()} • {activeSkep.skepNumber}
          </span>
          <h1 className="text-2xl font-bold text-slate-900 mt-0.5">
            Struktur Organisasi &amp; Tugas Pokok dan Fungsi Lengkap
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {ACTIVE_ORG_PROFILE.primaryCharterReferenceNote} • Nomor:{" "}
            <strong>{activeSkep.skepNumber}</strong> Tanggal {ACTIVE_ORG_PROFILE.primaryCharterDateLabel} ({totalTupoksiCount} Butir Tupoksi Utuh)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Switch View Mode: Bagan vs Dokumen Lengkap Lampiran II */}
          <div className="inline-flex bg-white border border-slate-200 p-1 rounded-xl shadow-sm">
            <button
              type="button"
              onClick={() => setViewTab("diagram")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                viewTab === "diagram"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Network className="h-3.5 w-3.5" />
              Bagan Struktur SKEP
            </button>
            <button
              type="button"
              onClick={() => setViewTab("lampiran2")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                viewTab === "lampiran2"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <BookOpenText className="h-3.5 w-3.5" />
              Naskah Lengkap Piagam Mandat ({totalTupoksiCount} Butir)
            </button>
          </div>

          {/* Optional SKEP Re-Org Controls (Strictly for Governance & Policy Admin) */}
          {isAdminGov && (
            <>
              <button
                type="button"
                onClick={() => setStudioMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
                  studioMode
                    ? "bg-amber-500 text-white border-amber-500"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <Wrench className="h-3.5 w-3.5" />
                {studioMode ? "Tutup Edit SKEP" : "Edit / Re-Org SKEP"}
              </button>
              {studioMode && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowAddUnitModal(true)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700"
                  >
                    <Plus className="h-3.5 w-3.5" /> Unit Baru
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCloneModal(true)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800"
                  >
                    <GitBranch className="h-3.5 w-3.5" /> Versi SKEP Baru
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* Show SKEP Version Selector only if admin created > 1 SKEP version */}
      {skepVersions.length > 1 && (
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-600 mr-1">
            Daftar Versi SKEP:
          </span>
          {skepVersions.map((ver) => (
            <button
              key={ver.id}
              type="button"
              onClick={() => setActiveSkepId(ver.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                ver.id === activeSkep.id
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-slate-50 text-slate-700 border-slate-200"
              }`}
            >
              {ver.skepNumber} ({ver.effectiveDate})
            </button>
          ))}
        </div>
      )}

      {viewTab === "diagram" ? (
        <div className="space-y-6">
          {/* OFFICIAL SK-DIR/010/IX/2026 BAGAN STRUKTUR ORGANISASI */}
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-soft p-6 sm:p-8 overflow-x-auto">
            <div className="min-w-[820px] space-y-6">
              {/* Top Tier: DIREKTORAT DIGITAL BUSINESS (Double Border) + Dashed SME Branch */}
              <div className="flex flex-col items-center">
                {directorate && (
                  <button
                    type="button"
                    onClick={() => setSelectedCode(directorate.code)}
                    className={`px-8 py-4 border-4 border-double transition text-center ${
                      selectedUnit.code === directorate.code
                        ? "border-indigo-600 bg-indigo-50/70 shadow-md"
                        : "border-slate-900 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <span className="inline-block font-mono text-[10px] font-extrabold px-2 py-0.5 rounded bg-slate-900 text-cyan-300 mb-1">
                      {directorate.code}
                    </span>
                    <p className="text-sm font-extrabold tracking-wide text-slate-900 uppercase">
                      DIREKTORAT
                    </p>
                    <p className="text-sm font-extrabold tracking-wide text-slate-900 uppercase">
                      DIGITAL BUSINESS
                    </p>
                  </button>
                )}

                {/* Stem + Right Branch to Group of Subject Matter Experts */}
                <div className="relative w-full flex justify-center py-4">
                  <div className="h-14 w-0.5 bg-slate-800" />
                  {advisoryGroups.map((adv) => (
                    <div
                      key={adv.code}
                      className="absolute left-1/2 top-1/2 -translate-y-1/2 flex items-center"
                    >
                      <div className="w-20 border-t-2 border-slate-800" />
                      <button
                        type="button"
                        onClick={() => setSelectedCode(adv.code)}
                        className={`px-5 py-2.5 border-2 border-dashed text-center transition ${
                          selectedUnit.code === adv.code
                            ? "border-indigo-600 bg-indigo-50/80 shadow-sm"
                            : "border-slate-800 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <span className="inline-block font-mono text-[10px] font-extrabold px-2 py-0.5 rounded bg-slate-900 text-cyan-300 mb-1">
                          {adv.code}
                        </span>
                        <p className="text-xs font-bold italic text-slate-900">
                          {adv.shortName}
                        </p>
                      </button>
                    </div>
                  ))}
                </div>

                {/* Horizontal Connector Bar Across 3 Divisions */}
                <div className="w-[78%] border-t-2 border-slate-800" />
              </div>

              {/* 3 Divisions Side-by-Side Exactly as Lampiran I Lembar ke-5 SK-DIR/010/IX/2026 */}
              <div className="grid grid-cols-3 gap-6 items-start">
                {divisions.map((div) => {
                  const allChildren = activeSkep.units.filter(
                    (u) => u.parentCode === div.code
                  );
                  const tribesChildren = allChildren.filter(
                    (c) => c.unitType === "AGILE_TRIBE"
                  );
                  const structuralDepts = allChildren.filter(
                    (c) => c.unitType !== "AGILE_TRIBE"
                  );
                  const isDivSelected = selectedUnit.code === div.code;

                  return (
                    <div key={div.code} className="flex flex-col items-center">
                      {/* Division Box */}
                      <button
                        type="button"
                        onClick={() => setSelectedCode(div.code)}
                        className={`w-full max-w-[260px] px-4 py-3.5 border-2 text-center transition ${
                          isDivSelected
                            ? "border-indigo-600 bg-indigo-50/80 shadow-md"
                            : "border-slate-900 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <span className="inline-block font-mono text-[10px] font-extrabold px-2 py-0.5 rounded bg-slate-900 text-cyan-300 mb-1">
                          {div.code}
                        </span>
                        <p className="text-xs font-bold italic text-slate-900 leading-snug">
                          {div.name}
                        </p>
                      </button>

                      {/* Stem below Division (with Dotted Digital of Tribes if present) */}
                      <div className="relative w-full flex justify-center py-4">
                        <div className="h-12 w-0.5 bg-slate-800" />
                        {tribesChildren.map((tr) => (
                          <div
                            key={tr.code}
                            className="absolute left-1/2 top-1/2 -translate-y-1/2 flex items-center z-10"
                          >
                            <div className="w-8 border-t-2 border-slate-800" />
                            <button
                              type="button"
                              onClick={() => setSelectedCode(tr.code)}
                              className={`px-3.5 py-2 border-2 border-dotted text-center transition ${
                                selectedUnit.code === tr.code
                                  ? "border-indigo-600 bg-indigo-50 font-bold"
                                  : "border-slate-700 bg-white hover:bg-slate-50"
                              }`}
                            >
                              <span className="inline-block font-mono text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 mb-0.5">
                                {tr.code}
                              </span>
                              <p className="text-[11px] font-semibold italic text-slate-900 whitespace-nowrap">
                                {tr.shortName}
                              </p>
                            </button>
                          </div>
                        ))}
                      </div>

                      {/* Department Cards under this Division */}
                      <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t-2 border-slate-800">
                        {structuralDepts.map((dept) => {
                          const active = selectedUnit.code === dept.code;
                          return (
                            <button
                              key={dept.code}
                              type="button"
                              onClick={() => setSelectedCode(dept.code)}
                              className={`p-3 border text-center transition flex flex-col justify-between min-h-[96px] ${
                                active
                                  ? "border-2 border-indigo-600 bg-indigo-50/90 shadow-sm"
                                  : "border-slate-800 bg-white hover:border-indigo-400 hover:bg-slate-50"
                              }`}
                            >
                              <div>
                                <span className="inline-block font-mono text-[10px] font-extrabold px-2 py-0.5 rounded bg-slate-900 text-cyan-300 mb-1.5">
                                  {dept.code}
                                </span>
                                <p className="text-[11px] font-bold italic text-slate-900 leading-snug">
                                  {dept.name}
                                </p>
                              </div>
                              <span className="mt-2 inline-block text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                                {dept.tupoksiItems.length} Butir Tupoksi
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* COMPLETE VERBATIM TUPOKSI INSPECTOR PANEL BELOW DIAGRAM */}
          <section className="bg-white rounded-2xl border border-slate-200/90 shadow-soft p-6 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-slate-200 pb-5">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                      getRoleBadge(
                        selectedUnit.threeLinesRole,
                        selectedUnit.functionalScopeIds.includes("FUNC_PKI_TRUST") || selectedUnit.code === ACTIVE_ORG_PROFILE.pkiUnitCode,
                        selectedUnit.functionalScopeIds.includes("FUNC_QA_COE")
                      ).cls
                    }`}
                  >
                    {
                      getRoleBadge(
                        selectedUnit.threeLinesRole,
                        selectedUnit.functionalScopeIds.includes("FUNC_PKI_TRUST") || selectedUnit.code === ACTIVE_ORG_PROFILE.pkiUnitCode,
                        selectedUnit.functionalScopeIds.includes("FUNC_QA_COE")
                      ).text
                    }
                  </span>
                  <span className="text-xs font-mono text-slate-500">
                    {selectedUnit.skepLampiranRef}
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                  {selectedUnit.tupoksiSectionCode
                    ? `${selectedUnit.tupoksiSectionCode}. ${selectedUnit.name}`
                    : selectedUnit.name}
                </h2>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 pt-1">
                  <span className="inline-flex items-center gap-1.5 font-mono text-indigo-700 font-semibold">
                    <Mail className="h-3.5 w-3.5" />
                    Akun Unit: {selectedUnit.defaultAccountEmail}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono font-bold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-md">
                    Unit Code: {selectedUnit.code}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Link
                  href={`/workbench?unit=${selectedUnit.code}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition"
                >
                  <Shield className="h-4 w-4" />
                  Buka Unit [{selectedUnit.code}] di Interview Workbench
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>

                {studioMode &&
                  isAdminGov &&
                  selectedUnit.unitType !== "DIRECTORATE" &&
                  selectedUnit.unitType !== "DIVISION" && (
                    <button
                      type="button"
                      onClick={() => {
                        deleteUnitFromActiveSkep(selectedUnit.code);
                        pushToast(`Unit ${selectedUnit.name} Dihapus`);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Hapus Unit
                    </button>
                  )}
              </div>
            </div>

            {/* Optional Admin Editor when Studio Mode is ON */}
            {studioMode && isAdminGov && (
              <div className="p-5 rounded-2xl bg-slate-900 text-white space-y-4">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Editor Struktur &amp; Tupoksi SKEP ({activeSkep.skepNumber})
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-300 mb-1">Nama Unit:</label>
                    <input
                      type="text"
                      value={selectedUnit.name}
                      onChange={(e) =>
                        upsertUnitInActiveSkep({
                          ...selectedUnit,
                          name: e.target.value,
                          shortName: e.target.value,
                        })
                      }
                      className="w-full p-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                    />
                  </div>
                  {selectedUnit.unitType !== "DIRECTORATE" &&
                    selectedUnit.unitType !== "DIVISION" && (
                      <div>
                        <label className="block text-slate-300 mb-1">
                          Induk Divisi:
                        </label>
                        <select
                          value={selectedUnit.parentCode ?? ACTIVE_ORG_PROFILE.directorateUnitCode}
                          onChange={(e) =>
                            upsertUnitInActiveSkep({
                              ...selectedUnit,
                              parentCode: e.target.value,
                            })
                          }
                          className="w-full p-2 rounded-lg bg-slate-800 border border-slate-700 text-white"
                        >
                          <option value={ACTIVE_ORG_PROFILE.directorateUnitCode}>Direktorat Digital Business</option>
                          {divisions.map((d) => (
                            <option key={d.code} value={d.code}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-300 mb-2">
                    Jangkar Mandat Fungsi COBIT 2019 (`FUNC_*`):
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto">
                    {functionalScopes.map((fs) => {
                      const assigned = selectedUnit.functionalScopeIds.includes(
                        fs.id
                      );
                      return (
                        <button
                          key={fs.id}
                          type="button"
                          onClick={() =>
                            toggleFunctionalMandate(selectedUnit.code, fs.id)
                          }
                          className={`p-2 rounded-lg border text-left flex items-center gap-2 text-xs ${
                            assigned
                              ? "bg-indigo-600/40 border-indigo-400 text-white"
                              : "bg-slate-800 border-slate-700 text-slate-400"
                          }`}
                        >
                          {assigned ? (
                            <CheckSquare className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <Square className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span className="truncate">
                            {fs.id} ({fs.cobitObjectives.join(",")})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* FULL NUMBERED TUPOKSI LIST (100% VERBATIM) */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                TUGAS POKOK DAN FUNGSI LENGKAP ({selectedUnit.tupoksiItems.length} Butir)
              </h3>
              <ol className="space-y-2.5 text-sm text-slate-800 list-decimal pl-6 leading-relaxed">
                {selectedUnit.tupoksiItems.map((point, idx) => (
                  <li key={idx} className="pl-1">
                    {point}
                  </li>
                ))}
              </ol>
            </div>

            {/* If a Division is selected, also show full Tupoksi of all Departments under it! */}
            {childUnitsOfSelected.length > 0 && (
              <div className="pt-5 border-t border-slate-200 space-y-5">
                <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-700">
                  Rincian Lengkap Tupoksi Seluruh Unit di Bawah {selectedUnit.name}
                </h3>
                <div className="space-y-5">
                  {childUnitsOfSelected.map((child) => (
                    <div
                      key={child.code}
                      className="p-5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-base font-bold text-slate-900">
                          {child.tupoksiSectionCode
                            ? `${child.tupoksiSectionCode}. ${child.name}`
                            : child.name}
                        </h4>
                        <span className="text-xs font-mono text-slate-500">
                          {child.skepLampiranRef}
                        </span>
                      </div>
                      <ol className="space-y-2 text-xs sm:text-sm text-slate-700 list-decimal pl-5 leading-relaxed">
                        {child.tupoksiItems.map((pt, i) => (
                          <li key={i} className="pl-1">
                            {pt}
                          </li>
                        ))}
                      </ol>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      ) : (
        /* TAB 2: FULL LAMPIRAN II DOCUMENT VIEW + SEARCH ACROSS ALL 108 ITEMS */
        <section className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Naskah Lengkap Tugas Pokok dan Fungsi — Lampiran II SK-DIR/010/IX/2026
              </h2>
              <p className="text-xs text-slate-500">
                Seluruh butir tupoksi ditampilkan utuh kata demi kata sesuai dokumen resmi tanpa diringkas
              </p>
            </div>
            <div className="relative w-full sm:w-80">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="Cari kata di seluruh Mandat (mis: PKI, Cloud, SOC, Architecture)..."
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          </div>

          {divisions.map((div) => {
            const depts = activeSkep.units.filter((u) => u.parentCode === div.code);
            const q = searchKeyword.trim().toLowerCase();

            const filteredDepts = depts.filter((d) => {
              if (!q) return true;
              return (
                d.code.toLowerCase().includes(q) ||
                d.name.toLowerCase().includes(q) ||
                d.tupoksiItems.some((item) => item.toLowerCase().includes(q))
              );
            });

            if (filteredDepts.length === 0) return null;

            return (
              <div
                key={div.code}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-soft overflow-hidden"
              >
                <div className="bg-slate-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Building2 className="h-4 w-4 text-indigo-400" />
                    <h3 className="text-sm sm:text-base font-bold uppercase tracking-wide">
                      [{div.code}] {div.name}
                    </h3>
                  </div>
                  <span className="text-xs text-slate-300">
                    {filteredDepts.length} Unit
                  </span>
                </div>

                <div className="divide-y divide-slate-200">
                  {filteredDepts.map((dept) => (
                    <div key={dept.code} className="p-6 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                            <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-slate-900 text-cyan-300">
                              {dept.code}
                            </span>
                            <span>
                              {dept.tupoksiSectionCode
                                ? `${dept.tupoksiSectionCode}. ${dept.name}`
                                : dept.name}
                            </span>
                          </h4>
                          <p className="text-xs font-mono text-indigo-600 mt-0.5">
                            Akun Login: {dept.defaultAccountEmail}
                          </p>
                        </div>
                        <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                          {dept.skepLampiranRef}
                        </span>
                      </div>

                      <ol className="space-y-2 text-xs sm:text-sm text-slate-800 list-decimal pl-6 leading-relaxed">
                        {dept.tupoksiItems.map((item, idx) => {
                          const isMatch =
                            q && item.toLowerCase().includes(q);
                          return (
                            <li
                              key={idx}
                              className={`pl-1 ${
                                isMatch
                                  ? "bg-amber-100/80 font-medium rounded px-1.5 py-0.5"
                                  : ""
                              }`}
                            >
                              {item}
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Optional Modal 1: Clone New SKEP */}
      {showCloneModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Buat Versi SKEP Baru (Jika Bulan Depan Ganti Struktur)
              </h3>
              <button
                type="button"
                onClick={() => setShowCloneModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateClone} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nomor SKEP Baru
                </label>
                <input
                  type="text"
                  required
                  value={newSkepNo}
                  onChange={(e) => setNewSkepNo(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama / Perihal SKEP
                </label>
                <input
                  type="text"
                  required
                  value={newSkepTitle}
                  onChange={(e) => setNewSkepTitle(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tanggal Berlaku
                </label>
                <input
                  type="date"
                  required
                  value={newSkepDate}
                  onChange={(e) => setNewSkepDate(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCloneModal(false)}
                  className="px-4 py-2 rounded-xl font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl font-bold bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  Salin dari {activeSkep.skepNumber}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Optional Modal 2: Add Unit with Full Tupoksi */}
      {showAddUnitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Tambah Departemen / Unit pada {activeSkep.skepNumber}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddUnitModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddUnit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Kode Unit
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="SEC"
                    value={addCode}
                    onChange={(e) => setAddCode(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tipe Unit
                  </label>
                  <select
                    value={addType}
                    onChange={(e) => setAddType(e.target.value as UnitType)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="DEPARTMENT">Department</option>
                    <option value="AGILE_TRIBE">Agile Tribe</option>
                    <option value="DIVISION">Division</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nama Resmi Unit Sesuai SKEP
                </label>
                <input
                  type="text"
                  required
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>
              {addType !== "DIVISION" && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Induk Divisi
                    </label>
                    <select
                      value={addParent}
                      onChange={(e) => setAddParent(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                    >
                      {divisions.map((d) => (
                        <option key={d.code} value={d.code}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Peran Three Lines
                    </label>
                    <select
                      value={addRole}
                      onChange={(e) =>
                        setAddRole(e.target.value as ThreeLinesRoleType)
                      }
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="FIRST_LINE">1st Line</option>
                      <option value="SECOND_LINE_VERIFIER">2nd Line Verifier</option>
                      <option value="SECOND_LINE_OPERATOR">2nd Line Operator</option>
                    </select>
                  </div>
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Daftar Lengkap Butir Tupoksi SKEP (1 baris = 1 butir):
                </label>
                <textarea
                  rows={4}
                  value={addTupoksiRaw}
                  onChange={(e) => setAddTupoksiRaw(e.target.value)}
                  placeholder="Tempel seluruh butir tupoksi resmi dari dokumen SKEP baru..."
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddUnitModal(false)}
                  className="px-4 py-2 rounded-xl font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl font-bold bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  Simpan Unit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
