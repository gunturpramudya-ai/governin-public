import type { AppAccessRole } from "@/lib/auth";
import type { CapaStatusType } from "@/types/cobit";

export type CapaDueUrgency = "CLOSED" | "OVERDUE" | "DUE_SOON" | "ON_TRACK";

export interface CapaDueEvaluation {
  urgency: CapaDueUrgency;
  daysDiff: number;
  label: string;
  badgeClass: string;
}

export function evaluateCapaDueStatus(
  dueDateIso: string,
  status: CapaStatusType,
  referenceIsoDate?: string
): CapaDueEvaluation {
  if (status === "VERIFIED_CLOSED") {
    return {
      urgency: "CLOSED",
      daysDiff: 0,
      label: "Selesai Ditutup",
      badgeClass: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
    };
  }

  if (status === "RISK_WAIVED") {
    return {
      urgency: "ON_TRACK",
      daysDiff: 0,
      label: `Waiver s.d. ${dueDateIso}`,
      badgeClass: "bg-purple-50 text-purple-700 ring-1 ring-purple-600/20",
    };
  }

  const refStr = referenceIsoDate ?? new Date().toISOString().slice(0, 10);
  const dueMs = Date.parse(`${dueDateIso}T00:00:00Z`);
  const refMs = Date.parse(`${refStr}T00:00:00Z`);

  if (Number.isNaN(dueMs) || Number.isNaN(refMs)) {
    return {
      urgency: "ON_TRACK",
      daysDiff: 0,
      label: dueDateIso,
      badgeClass: "bg-slate-100 text-slate-700",
    };
  }

  const daysDiff = Math.round((dueMs - refMs) / (1000 * 60 * 60 * 24));

  if (daysDiff < 0) {
    const lateDays = Math.abs(daysDiff);
    return {
      urgency: "OVERDUE",
      daysDiff,
      label: `Melewati tenggat ${lateDays} hari`,
      badgeClass: "bg-rose-50 text-rose-700 ring-1 ring-rose-600/25 font-bold",
    };
  }

  if (daysDiff === 0) {
    return {
      urgency: "DUE_SOON",
      daysDiff: 0,
      label: "Jatuh tempo hari ini",
      badgeClass: "bg-amber-50 text-amber-800 ring-1 ring-amber-600/25 font-bold",
    };
  }

  if (daysDiff <= 14) {
    return {
      urgency: "DUE_SOON",
      daysDiff,
      label: `${daysDiff} hari lagi (${dueDateIso})`,
      badgeClass: "bg-amber-50 text-amber-800 ring-1 ring-amber-600/20",
    };
  }

  return {
    urgency: "ON_TRACK",
    daysDiff,
    label: `Tenggat: ${dueDateIso}`,
    badgeClass: "bg-slate-100 text-slate-600",
  };
}

const AUDIT_ACTION_LABELS: Record<string, string> = {
  LOGIN_SESSION: "Login Sesi Pengguna",
  SUBMIT_UNIT_SURVEY: "Pengiriman Survei Unit",
  VERIFY_INTERVIEW_SCORE: "Verifikasi Skor Wawancara",
  SET_TARGET_LEVEL: "Penetapan Target Level",
  APPLY_DESIGN_FACTOR_TARGETS: "Terapkan Target Design Factors",
  UPDATE_DESIGN_FACTORS: "Perbarui Parameter Design Factors",
  CREATE_CAPA_TICKET: "Penerbitan Tiket CAPA",
  UPDATE_CAPA_STATUS: "Pembaruan Status CAPA",
  APPROVE_RISK_WAIVER: "Persetujuan Risk Waiver",
  UPLOAD_EVIDENCE_S3: "Unggah Bukti Fisik S3",
  VERIFY_EVIDENCE_SHA256: "Uji Integritas Hash SHA-256",
  APPROVE_EVIDENCE_GOV: "Pengesahan Bukti Fisik",
  ISSUE_BERITA_ACARA: "Penerbitan Berita Acara Resmi",
  COUNTERSIGN_BERITA_ACARA: "Tanda Tangan Persetujuan Unit",
  CREATE_COBIT_QUESTION: "Tambah Pertanyaan COBIT",
  EDIT_COBIT_QUESTION: "Ubah Pertanyaan COBIT",
  DELETE_COBIT_QUESTION: "Hapus Pertanyaan Kustom",
  RESET_COBIT_QUESTION_DEFAULT: "Reset Pertanyaan ke Bawaan",
  CREATE_ASSESSMENT_CAMPAIGN: "Buka Periode Semester Baru",
  LOCK_CAMPAIGN_PERIOD: "Kunci & Arsipkan Periode",
  UPDATE_CAMPAIGN_PERIOD: "Perbarui Status Periode",
  UPDATE_SKEP_STRUCTURE: "Perbarui Struktur Organisasi",
  RESET_BASELINE_STATE: "Reset Data Operasional ke Baseline",
  VERIFY_WORM_PROTECTION: "Uji Ketahanan Trigger WORM",
  SEED_ACTIVE_ORG_PROFILE: "Inisialisasi Profil Organisasi",
};

export function humanizeAuditAction(actionCode: string): string {
  return AUDIT_ACTION_LABELS[actionCode] ?? actionCode.replace(/_/g, " ");
}

export interface NavItemConfig {
  href: string;
  label: string;
  sublabel: string;
  iconKey:
    | "dashboard"
    | "myUnit"
    | "workbench"
    | "capa"
    | "vault"
    | "beritaAcara"
    | "campaigns"
    | "designFactors"
    | "questionBank"
    | "auditTrail"
    | "orgMap"
    | "guide";
  adminOnlyHint?: boolean;
}

export interface NavSectionGroup {
  sectionTitle: string;
  items: NavItemConfig[];
}

export function buildNavigationGroups(
  role: AppAccessRole | undefined,
  govUnitCode: string,
  primaryCharterNumber: string
): NavSectionGroup[] {
  const isRespondent = role === "DEPT_RESPONDENT";

  const dashboardItem: NavItemConfig = {
    href: "/",
    label: "Dashboard Eksekutif",
    sublabel: "Ringkasan Radar & Kesenjangan",
    iconKey: "dashboard",
  };

  const myUnitItem: NavItemConfig = {
    href: "/my-unit",
    label: "Workspace Unit Saya",
    sublabel: "Isi Survei, Tupoksi & CAPA Unit",
    iconKey: "myUnit",
  };

  return [
    {
      sectionTitle: "Ringkasan & Unit Kerja",
      items: isRespondent
        ? [myUnitItem, dashboardItem]
        : [dashboardItem, myUnitItem],
    },
    {
      sectionTitle: "Asesmen & Tindak Lanjut",
      items: [
        {
          href: "/workbench",
          label: "Meja Wawancara",
          sublabel: `Verifikasi ${govUnitCode} (Level 0–5)`,
          iconKey: "workbench",
        },
        {
          href: "/capa",
          label: "Tindak Lanjut CAPA",
          sublabel: "Remediasi SOP & Risk Waiver",
          iconKey: "capa",
        },
        {
          href: "/evidence-vault",
          label: "Brankas Bukti S3",
          sublabel: "Dokumen PDF/Gambar & SHA-256",
          iconKey: "vault",
        },
        {
          href: "/berita-acara",
          label: "Berita Acara Resmi",
          sublabel: "Rapor A4 & Tanda Tangan",
          iconKey: "beritaAcara",
        },
      ],
    },
    {
      sectionTitle: "Konfigurasi Tata Kelola",
      items: [
        {
          href: "/campaigns",
          label: "Periode Semester",
          sublabel: "Siklus Asesmen & Tren",
          iconKey: "campaigns",
          adminOnlyHint: true,
        },
        {
          href: "/design-factors",
          label: "Target & Design Factors",
          sublabel: "Penetapan Target Level 1–5",
          iconKey: "designFactors",
          adminOnlyHint: true,
        },
        {
          href: "/question-bank",
          label: "Bank Pertanyaan COBIT",
          sublabel: "Kelola 40 Objektif Kuesioner",
          iconKey: "questionBank",
          adminOnlyHint: true,
        },
      ],
    },
    {
      sectionTitle: "Referensi & Kepatuhan",
      items: [
        {
          href: "/audit-trail",
          label: "Jejak Audit WORM",
          sublabel: "Riwayat Perubahan Imutabel",
          iconKey: "auditTrail",
        },
        {
          href: "/org-map",
          label: "Struktur Organisasi",
          sublabel: primaryCharterNumber,
          iconKey: "orgMap",
        },
        {
          href: "/guide",
          label: "Panduan & Direktori Akun",
          sublabel: "SOP & Daftar Unit Kerja",
          iconKey: "guide",
        },
      ],
    },
  ];
}
