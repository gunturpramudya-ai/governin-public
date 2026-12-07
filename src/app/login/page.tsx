"use client";

import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";

import React, { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  DEFAULT_SHARED_PASSWORD,
  DEPARTMENT_ACCOUNTS,
  DepartmentAccount,
} from "@/lib/auth";
import { useGovernanceStore } from "@/context/GovernanceStore";

const GROUP_FILTERS = ACTIVE_ORG_PROFILE.loginDivisionFilters;

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams?.get("next") || "/";
  const { refreshAuthSession, pushToast } = useGovernanceStore();

  const [identifier, setIdentifier] = useState(ACTIVE_ORG_PROFILE.governanceUnitCode);
  const [password, setPassword] = useState(DEFAULT_SHARED_PASSWORD);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [groupFilter, setGroupFilter] = useState<string>("SEMUA");
  const [searchAcc, setSearchAcc] = useState("");

  const filteredAccounts = useMemo(() => {
    return DEPARTMENT_ACCOUNTS.filter((acc) => {
      const matchGroup =
        groupFilter === "SEMUA" || acc.divisionGroup === groupFilter;
      const q = searchAcc.trim().toLowerCase();
      const matchSearch =
        !q ||
        acc.unitCode.toLowerCase().includes(q) ||
        acc.unitName.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        acc.threeLinesLabel.toLowerCase().includes(q);
      return matchGroup && matchSearch;
    });
  }, [groupFilter, searchAcc]);

  const performLogin = async (targetIdentifier: string, targetPassword: string) => {
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetIdentifier, password: targetPassword }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          data.message || "Kode Unit Kerja / Email atau kata sandi tidak sesuai."
        );
        setLoading(false);
        return;
      }

      await refreshAuthSession();
      pushToast(
        `Login Berhasil: [${data.user.unitCode}] ${data.user.unitName}`,
        `Peran Aktif: ${data.user.threeLinesLabel}`,
        "success"
      );

      const destination =
        nextPath && nextPath !== "/"
          ? nextPath
          : data.user.role === "DEPT_RESPONDENT"
          ? "/my-unit"
          : "/";

      router.push(destination);
      router.refresh();
    } catch {
      setErrorMsg("Gagal menghubungi server autentikasi.");
      setLoading(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(identifier, password);
  };

  const handleSelectAccount = (acc: DepartmentAccount) => {
    setIdentifier(acc.unitCode);
    setPassword(acc.passwordPlain);
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#090D16]">
      {/* Left 5 Cols: Enterprise Charter Identity & Login Form */}
      <div className="lg:col-span-5 p-6 sm:p-10 flex flex-col justify-between text-white border-b lg:border-b-0 lg:border-r border-slate-800">
        <div className="space-y-6">
          <div className="flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-indigo-500 via-blue-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <ShieldCheck className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold tracking-tight">GOVERNIN</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/30">
                  v4.0 • COBIT 2019
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {ACTIVE_ORG_PROFILE.orgShortName} • {ACTIVE_ORG_PROFILE.directorateName}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-white/10 text-cyan-300 ring-1 ring-white/15">
              <Sparkles className="h-3.5 w-3.5" />
              {ACTIVE_ORG_PROFILE.editionBadge} • {ACTIVE_ORG_PROFILE.primaryCharterNumber}
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold leading-tight">
              Portal Login Tata Kelola TI Lintas Unit Kerja
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Gunakan <strong>Kode Unit Kerja</strong> (contoh:{" "}
              <code className="text-cyan-300 font-mono font-bold">
                {ACTIVE_ORG_PROFILE.governanceUnitCode}
              </code>
              ,{" "}
              <code className="text-cyan-300 font-mono font-bold">
                {ACTIVE_ORG_PROFILE.defaultDivisionCode}
              </code>
              ,{" "}
              <code className="text-cyan-300 font-mono font-bold">
                {ACTIVE_ORG_PROFILE.sampleOpsUnitCode}
              </code>
              ,{" "}
              <code className="text-cyan-300 font-mono font-bold">
                {ACTIVE_ORG_PROFILE.pkiUnitCode}
              </code>
              ) atau email korporat.{" "}
              <strong>
                {ACTIVE_ORG_PROFILE.governanceUnitCode} (
                {ACTIVE_ORG_PROFILE.governanceUnitName})
              </strong>{" "}
              memegang otoritas penuh verifikasi tata kelola, sementara unit lainnya mengisi survei &amp; tindak lanjut CAPA.
            </p>
          </div>

          {/* Login Form Card */}
          <div className="bg-slate-900/95 p-6 rounded-2xl border border-slate-800 space-y-4 shadow-xl">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-start gap-2 text-xs text-rose-200">
                <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Kode Unit Kerja atau Email (Contoh: <code className="text-indigo-300">{ACTIVE_ORG_PROFILE.governanceUnitCode}</code> / <code className="text-indigo-300">{ACTIVE_ORG_PROFILE.accounts[0]?.email}</code>)
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={`Ketik Kode Unit (${ACTIVE_ORG_PROFILE.governanceUnitCode}, ${ACTIVE_ORG_PROFILE.architectureUnitCode}, ${ACTIVE_ORG_PROFILE.sampleOpsUnitCode}...) atau Email`}
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-slate-950 border border-slate-700 text-white font-semibold focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Kata Sandi (Default Semua Unit: <code className="text-indigo-300">{DEFAULT_SHARED_PASSWORD}</code>)
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPass ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-bold shadow-lg shadow-indigo-600/25 transition"
              >
                <KeyRound className="h-4 w-4" />
                {loading ? "Memverifikasi Sesi..." : "Masuk ke Aplikasi"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        <div className="pt-6 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Profil Aktif: {ACTIVE_ORG_PROFILE.profileId} ({ACTIVE_ORG_PROFILE.primaryCharterNumber})</span>
          <span>Standar COBIT 2019 &amp; ISO/IEC 330xx</span>
        </div>
      </div>

      {/* Right 7 Cols: Interactive Directory of Official Unit Codes */}
      <div className="lg:col-span-7 bg-[#F8FAFC] p-6 sm:p-10 overflow-y-auto">
        <div className="max-w-3xl mx-auto space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Direktori Kode Unit Kerja Resmi
              </span>
              <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                Pilih Unit Kerja ({ACTIVE_ORG_PROFILE.units.map((u) => u.code).join(", ")})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Klik kartu untuk mengisi Kode Unit otomatis atau klik <strong>Masuk &rarr;</strong>
              </p>
            </div>

            <div className="relative w-full sm:w-60 shrink-0">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchAcc}
                onChange={(e) => setSearchAcc(e.target.value)}
                placeholder={`Cari kode (${ACTIVE_ORG_PROFILE.governanceUnitCode}, ${ACTIVE_ORG_PROFILE.sampleOpsUnitCode})...`}
                className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>
          </div>

          {/* Division Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {GROUP_FILTERS.map((gf) => (
              <button
                key={gf.key}
                type="button"
                onClick={() => setGroupFilter(gf.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  groupFilter === gf.key
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {gf.label}
              </button>
            ))}
          </div>

          {/* Account Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredAccounts.map((acc) => {
              const isSelected =
                identifier.trim().toLowerCase() === acc.email.toLowerCase() ||
                identifier.trim().toUpperCase() === acc.unitCode;
              const isGov = acc.role === "GOV_POLICY_ADMIN";
              const isArch = acc.role === "ARCH_GATEKEEPER";

              return (
                <div
                  key={acc.unitCode}
                  onClick={() => handleSelectAccount(acc)}
                  className={`cursor-pointer p-4 rounded-2xl border-2 transition flex flex-col justify-between gap-3 ${
                    isSelected
                      ? "border-indigo-600 bg-indigo-50/60 shadow-sm"
                      : "border-slate-200 bg-white hover:border-indigo-300"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-md bg-slate-900 text-cyan-300">
                          {acc.unitCode}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isGov
                              ? "bg-indigo-600 text-white"
                              : isArch
                              ? "bg-emerald-100 text-emerald-800"
                              : acc.role === "EXECUTIVE_DIRECTOR"
                              ? "bg-purple-100 text-purple-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {acc.threeLinesLabel}
                        </span>
                      </div>
                      {isSelected && (
                        <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />
                      )}
                    </div>

                    <div className="flex items-start gap-2">
                      <Building2 className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-slate-900 leading-snug">
                          {acc.unitName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {acc.divisionGroup}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-indigo-700 truncate">
                      {acc.email}
                    </span>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={(e) => {
                        e.stopPropagation();
                        setIdentifier(acc.unitCode);
                        setPassword(acc.passwordPlain);
                        performLogin(acc.unitCode, acc.passwordPlain);
                      }}
                      className="shrink-0 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-indigo-600 text-white text-[11px] font-bold transition"
                    >
                      Masuk ({acc.unitCode}) &rarr;
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#090D16] text-slate-300 flex items-center justify-center text-sm">
          Memuat Portal Login Unit Kerja...
        </div>
      }
    >
      <LoginInner />
    </Suspense>
  );
}
