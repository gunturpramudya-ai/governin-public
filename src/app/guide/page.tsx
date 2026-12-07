"use client";

import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";

import React from "react";
import Link from "next/link";
import {
  BookOpen,
  Building2,
  Calculator,
  Compass,
  GitBranch,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { DEFAULT_SHARED_PASSWORD, DEPARTMENT_ACCOUNTS } from "@/lib/auth";

export default function PlaybookGuidePage() {
  return (
    <div className="space-y-8">
      {/* Hero Header */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-lg">
        <div className="max-w-3xl space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-indigo-200 text-xs font-semibold ring-1 ring-white/15">
            <BookOpen className="h-3.5 w-3.5" />
            Buku Panduan Operasional &amp; Matriks Hak Akses
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Panduan Penggunaan Sistem Governin v4.0 (COBIT 2019)
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Pedoman langkah demi langkah bagi <strong>Governance &amp; Policy Department</strong> selaku penanggung jawab penuh tata kelola bisnis digital, serta seluruh <strong>Departemen, Divisi, &amp; Pimpinan {ACTIVE_ORG_PROFILE.orgLegalName}</strong>.
          </p>
        </div>
      </div>

      {/* Section 1: Pembagian Peran Berdasarkan Tupoksi {ACTIVE_ORG_PROFILE.primaryCharterNumber} */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-soft space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase text-indigo-600">
                1. Penanggung Jawab &amp; Operator Utama (2nd Line)
              </span>
              <h2 className="text-base font-bold text-slate-900">
                Governance &amp; Policy Department
              </h2>
            </div>
          </div>
          <ol className="text-xs sm:text-sm text-slate-700 space-y-2 list-decimal pl-5 leading-relaxed">
            <li>
              Login menggunakan akun <code className="font-mono text-indigo-700">{ACTIVE_ORG_PROFILE.accounts[0]?.email}</code>.
            </li>
            <li>
              Memegang wewenang penuh tata kelola bisnis digital (kebijakan, kepatuhan, manajemen risiko, tata kelola data, dan etika teknologi) sesuai {ACTIVE_ORG_PROFILE.primaryCharterNumber}.
            </li>
            <li>
              Membuka <strong>Interview Workbench</strong> &rarr; memilih <strong>Unit Kerja</strong> sasaran wawancara terlebih dahulu &rarr; menilai <strong>Objektif COBIT 2019 yang spesifik milik unit tersebut</strong> menggunakan skor 2 dimensi (40% Keberadaan SOP + 60% Konsistensi Bukti).
            </li>
            <li>
              Menerbitkan serta memverifikasi penutupan tiket <strong>CAPA</strong> di seluruh departemen dan mengelola versi struktur SKEP bila terjadi re-organisasi.
            </li>
          </ol>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-soft space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase text-sky-600">
                2. Responden Operasional &amp; Teknis (1st Line)
              </span>
              <h2 className="text-base font-bold text-slate-900">
                Departemen Komersial, Produk, Operasi, CA, QA Solusi &amp; Tribes
              </h2>
            </div>
          </div>
          <ol className="text-xs sm:text-sm text-slate-700 space-y-2 list-decimal pl-5 leading-relaxed">
            <li>
              Seluruh departemen pelaksana—termasuk <strong>Quality Assurance Department</strong> yang berfokus pada pengujian kualitas produk/solusi digital &amp; UAT (<strong>BAI07</strong>)—login menggunakan akun departemen masing-masing.
            </li>
            <li>
              Buka menu <strong>Workspace Unit Saya</strong> untuk meninjau butir lengkap Tupoksi {ACTIVE_ORG_PROFILE.primaryCharterNumber} milik departemennya.
            </li>
            <li>
              Mengisi kartu <strong>Pra-Survei Kesiapan Proses COBIT 2019</strong> sesuai praktik kerja sehari-hari sebelum sesi wawancara.
            </li>
            <li>
              Menjalankan perbaikan SOP/kontrol pada kartu <strong>CAPA Unit Saya</strong> dan mengirimkan bukti penyelesaian kepada <em>Governance &amp; Policy Department</em>.
            </li>
          </ol>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-soft space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase text-emerald-600">
                3. Penyelaras Arsitektur &amp; Roadmap Teknologi
              </span>
              <h2 className="text-base font-bold text-slate-900">
                Planning &amp; Architecture Department
              </h2>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            Login menggunakan akun <code className="font-mono text-emerald-700">{ACTIVE_ORG_PROFILE.accounts[1]?.email}</code> untuk mengisi kesiapan proses <strong>APO03 (Enterprise Architecture)</strong> dan <strong>APO10 (Pemilihan Vendor Platform)</strong>, serta memastikan keselarasan <em>blueprint</em> arsitektur digital dan platform horizontal lintas proyek.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-soft space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase text-purple-600">
                4. Pengarah Eksekutif &amp; Pemilik Risiko (EDM)
              </span>
              <h2 className="text-base font-bold text-slate-900">
                Direktur Digital Business, Kepala Divisi &amp; Group of SMEs
              </h2>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            Memantau peta radar kesenjangan kapabilitas COBIT 2019 di <strong>Executive Command</strong> serta menandatangani persetujuan pengecualian risiko berbatas waktu (<strong>Digital Risk Waiver 30 Hari</strong>) pada menu <strong>CAPA &amp; Risk Waiver</strong> apabila terdapat peluncuran bisnis mendesak.
          </p>
        </div>
      </section>

      {/* Section 2: Rumus Skoring COBIT 2019 & Antisipasi Ganti SKEP */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-soft space-y-3">
          <div className="flex items-center gap-2 text-slate-900 font-bold">
            <Calculator className="h-5 w-5 text-indigo-600" />
            <h3>Aturan Skoring ISO/IEC 330xx (N–P–L–F) &amp; Sequential Gate</h3>
          </div>
          <ul className="text-xs sm:text-sm text-slate-700 space-y-2 list-disc pl-5 leading-relaxed">
            <li>
              <strong>Rumus Verifikasi 2 Dimensi:</strong>{" "}
              <code>Skor Akhir = (40% &times; Keberadaan SOP Tertulis) + (60% &times; Konsistensi Bukti Pelaksanaan)</code>.
            </li>
            <li>
              <strong>N (Not Achieved):</strong> 0% – 15% &rarr; Capability Level 0.
            </li>
            <li>
              <strong>P (Partially Achieved):</strong> &gt;15% – 50% &rarr; Tertahan di Level sebelumnya.
            </li>
            <li>
              <strong>L (Largely Achieved):</strong> &gt;50% – 85% &rarr; Tertahan di Level sebelumnya.
            </li>
            <li>
              <strong>F (Fully Achieved):</strong> &gt;85% – 100% &rarr; <strong>Lulus Sequential Gate</strong> dan membuka penilaian Level berikutnya mulai dari <strong>Level 0 (Incomplete) s.d. Level 5 (Optimizing)</strong>!
            </li>
            <li>
              <strong>Penetapan Target Direktorat (Level 1–5):</strong> Buka menu <strong>Target &amp; Design Factors</strong> untuk menghitung rekomendasi target menggunakan parameter DF1–DF9 COBIT 2019 atau menetapkannya secara spesifik per unit.
            </li>
          </ul>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-soft space-y-3">
          <div className="flex items-center gap-2 text-slate-900 font-bold">
            <GitBranch className="h-5 w-5 text-indigo-600" />
            <h3>Cara Menghadapi Perubahan Struktur (SKEP Baru Bulan Depan)</h3>
          </div>
          <ol className="text-xs sm:text-sm text-slate-700 space-y-2 list-decimal pl-5 leading-relaxed">
            <li>
              Login sebagai <strong>Governance &amp; Policy</strong> lalu buka menu <strong>Struktur &amp; Tupoksi SKEP</strong>.
            </li>
            <li>
              Klik tombol <strong>Edit / Re-Org SKEP</strong> &rarr; klik <strong>Versi SKEP Baru</strong> untuk menggandakan struktur tanpa merusak arsip {ACTIVE_ORG_PROFILE.primaryCharterNumber}.
            </li>
            <li>
              Tambahkan/ubah unit sesuai SKEP baru, tempel butir tupoksi resminya, lalu centang jangkar fungsi <code>FUNC_*</code> pada unit pemegang mandat baru. Seluruh kuesioner COBIT &amp; tiket CAPA otomatis mengalir ke unit baru!
            </li>
          </ol>
        </div>
      </section>

      {/* Section 3: Complete Directory Table of All 17 Department Accounts */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-soft overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5 text-indigo-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Daftar Lengkap 17 Akun Login Unit &amp; Departemen ({ACTIVE_ORG_PROFILE.primaryCharterNumber})
              </h2>
              <p className="text-xs text-slate-500">
                Kata sandi awal seluruh akun untuk pengujian internal:{" "}
                <code className="font-mono font-bold text-indigo-700">
                  {DEFAULT_SHARED_PASSWORD}
                </code>
              </p>
            </div>
          </div>
          <Link
            href="/my-unit"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Buka Workspace Unit Saya
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500">
                <th className="py-3.5 px-5">Kode Unit</th>
                <th className="py-3.5 px-4">Owner Name / Unit Resmi</th>
                <th className="py-3.5 px-4">Kelompok Divisi</th>
                <th className="py-3.5 px-4">Email Login</th>
                <th className="py-3.5 px-4">Peran di Aplikasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {DEPARTMENT_ACCOUNTS.map((acc) => (
                <tr key={acc.email} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-5">
                    <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-md bg-slate-900 text-cyan-300">
                      {acc.unitCode}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-900">
                    {acc.unitName}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">
                    {acc.divisionGroup}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-indigo-700 font-semibold">
                    {acc.email}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-block text-[11px] font-bold px-2.5 py-1 rounded-full ${
                        acc.role === "GOV_POLICY_ADMIN"
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 text-slate-800"
                      }`}
                    >
                      {acc.threeLinesLabel}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
