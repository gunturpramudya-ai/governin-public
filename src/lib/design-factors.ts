import {
  AchievedCapabilityLevel,
  CobitDomain,
  DesignFactorsInput,
  EvaluableLevel,
  ObjectiveTargetRecommendation,
  TargetCapabilityLevel,
} from "@/types/cobit";

export interface CapabilityLevelMeta {
  level: AchievedCapabilityLevel;
  name: string;
  shortTag: string;
  gateRule: string;
  summary: string;
}

export const COBIT_CAPABILITY_LEVELS: CapabilityLevelMeta[] = [
  {
    level: 0,
    name: "Incomplete",
    shortTag: "<=15% (N)",
    gateRule: "Skor aktivitas Level 2 <= 15% (Not Achieved)",
    summary:
      "Proses belum berjalan, tidak terstruktur, atau gagal mencapai tujuan dasarnya.",
  },
  {
    level: 1,
    name: "Initial (Performed)",
    shortTag: "16–85% Lvl 2",
    gateRule: "Skor aktivitas Level 2 berada di 16% – 85% (P / L)",
    summary:
      "Proses berjalan secara reaktif/ad-hoc mengandalkan inisiatif individu tanpa standar baku.",
  },
  {
    level: 2,
    name: "Managed",
    shortTag: ">85% Lvl 2 (F)",
    gateRule: "Kumpulan aktivitas Level 2 mencapai >85% (Fully Achieved)",
    summary:
      "Proses direncanakan, memiliki SOP/aturan kerja unit, dipantau, dan buktinya terekam konsisten.",
  },
  {
    level: 3,
    name: "Defined",
    shortTag: ">85% Lvl 3 (F)",
    gateRule: "Lulus Level 2 DAN kumpulan aktivitas Level 3 mencapai >85% (F)",
    summary:
      "Proses terstandarisasi baku lintas divisi se-Direktorat/Perusahaan dan terintegrasi antar-unit.",
  },
  {
    level: 4,
    name: "Quantitative",
    shortTag: ">85% Lvl 4 (F)",
    gateRule: "Lulus Level 3 DAN kumpulan aktivitas Level 4 mencapai >85% (F)",
    summary:
      "Kinerja proses dikendalikan secara kuantitatif/statistik melalui metrik KPI real-time & prediktif.",
  },
  {
    level: 5,
    name: "Optimizing",
    shortTag: ">85% Lvl 5 (F)",
    gateRule: "Lulus Level 4 DAN kumpulan aktivitas Level 5 mencapai >85% (F)",
    summary:
      "Proses terotomasi, mengacu benchmark terbaik industri, dan terus ditingkatkan secara proaktif.",
  },
];

export const DEFAULT_ENTERPRISE_DESIGN_FACTORS: DesignFactorsInput = {
  df1GrowthAcquisition: 5,
  df1InnovationDifferentiation: 5,
  df1CostLeadership: 3,
  df1ClientServiceStability: 5,
  df3InvestmentPortfolioRisk: 4,
  df3ProgramDeliveryRisk: 4,
  df3VendorAllianceRisk: 4,
  df3RegulatoryDataComplianceRisk: 5,
  df3CyberSecInfrastructureRisk: 5,
  df5HighThreatPct: 80,
  df6HighCompliancePct: 85,
  df7StrategicItRole: 5,
  df8OutsourcingAllianceIntensity: 4,
  df9AgileDevopsAdoption: 4,
};

export const DESIGN_FACTOR_PRESETS: Record<
  string,
  { label: string; description: string; values: DesignFactorsInput }
> = {
  ENTERPRISE_STRATEGIC_PKI: {
    label: "Profil Resmi Enterprise Digital Business (High Compliance PKI & Agile)",
    description:
      "Sesuai konteks SK-DIR/010/IX/2026: regulasi ketat CA/PKI, UU PDP & ISO 27001, inovasi SaaS/Digital Identity, serta eksekusi Agile Tribes (TRB).",
    values: DEFAULT_ENTERPRISE_DESIGN_FACTORS,
  },
  COMMERCIAL_EXPANSION: {
    label: "Profil Akselerasi Komersial, Kemitraan & Portofolio",
    description:
      "Menitikberatkan ekspansi pasar Enterprise/Government (COM), aliansi strategis (PRT), dan kecepatan delivery solusi (DLV/DEV).",
    values: {
      df1GrowthAcquisition: 5,
      df1InnovationDifferentiation: 5,
      df1CostLeadership: 4,
      df1ClientServiceStability: 4,
      df3InvestmentPortfolioRisk: 5,
      df3ProgramDeliveryRisk: 5,
      df3VendorAllianceRisk: 5,
      df3RegulatoryDataComplianceRisk: 4,
      df3CyberSecInfrastructureRisk: 4,
      df5HighThreatPct: 60,
      df6HighCompliancePct: 65,
      df7StrategicItRole: 5,
      df8OutsourcingAllianceIntensity: 5,
      df9AgileDevopsAdoption: 5,
    },
  },
  FOUNDATION_STABILIZATION: {
    label: "Profil Stabilisasi Fondasi Dasar (Pembenahan Awal)",
    description:
      "Profil konservatif untuk organisasi yang baru berbenah dari Capability Level 0–1 agar fokus ke disiplin dasar Level 2–3.",
    values: {
      df1GrowthAcquisition: 3,
      df1InnovationDifferentiation: 3,
      df1CostLeadership: 3,
      df1ClientServiceStability: 4,
      df3InvestmentPortfolioRisk: 3,
      df3ProgramDeliveryRisk: 3,
      df3VendorAllianceRisk: 3,
      df3RegulatoryDataComplianceRisk: 4,
      df3CyberSecInfrastructureRisk: 4,
      df5HighThreatPct: 45,
      df6HighCompliancePct: 55,
      df7StrategicItRole: 3,
      df8OutsourcingAllianceIntensity: 3,
      df9AgileDevopsAdoption: 3,
    },
  },
};

interface ObjectiveWeightSpec {
  growth: number;
  innovation: number;
  stability: number;
  portfolioRisk: number;
  deliveryRisk: number;
  vendorRisk: number;
  complianceRisk: number;
  cyberRisk: number;
  threatDf5: number;
  complianceDf6: number;
  strategicDf7: number;
  sourcingDf8: number;
  agileDf9: number;
  drivers: string[];
}

const OBJECTIVE_WEIGHTS: Record<string, ObjectiveWeightSpec> = {
  EDM01: {
    growth: 0.5, innovation: 0.4, stability: 0.7, portfolioRisk: 0.5, deliveryRisk: 0.3,
    vendorRisk: 0.3, complianceRisk: 0.8, cyberRisk: 0.4, threatDf5: 0.4, complianceDf6: 0.8,
    strategicDf7: 1.0, sourcingDf8: 0.3, agileDf9: 0.3,
    drivers: ["DF7 Peran Strategis TI", "DF6 Kepatuhan Regulasi", "DF1 Stabilitas Layanan"],
  },
  EDM02: {
    growth: 1.0, innovation: 0.9, stability: 0.4, portfolioRisk: 1.0, deliveryRisk: 0.6,
    vendorRisk: 0.3, complianceRisk: 0.2, cyberRisk: 0.2, threatDf5: 0.1, complianceDf6: 0.2,
    strategicDf7: 0.9, sourcingDf8: 0.3, agileDf9: 0.5,
    drivers: ["DF1 Pertumbuhan & Inovasi", "DF3 Risiko Portofolio Investasi", "DF7 Strategic IT"],
  },
  EDM03: {
    growth: 0.4, innovation: 0.4, stability: 0.8, portfolioRisk: 0.7, deliveryRisk: 0.5,
    vendorRisk: 0.6, complianceRisk: 1.0, cyberRisk: 1.0, threatDf5: 0.9, complianceDf6: 0.9,
    strategicDf7: 0.8, sourcingDf8: 0.5, agileDf9: 0.3,
    drivers: ["DF3 Profil Risiko Siber & Regulasi", "DF5 Lanskap Ancaman", "DF6 Kepatuhan"],
  },
  APO01: {
    growth: 0.4, innovation: 0.4, stability: 0.8, portfolioRisk: 0.4, deliveryRisk: 0.5,
    vendorRisk: 0.4, complianceRisk: 0.9, cyberRisk: 0.6, threatDf5: 0.5, complianceDf6: 0.9,
    strategicDf7: 0.8, sourcingDf8: 0.4, agileDf9: 0.5,
    drivers: ["DF6 Kepatuhan Kebijakan", "DF7 Peran Strategis TI", "DF1 Stabilitas Layanan"],
  },
  APO02: {
    growth: 1.0, innovation: 0.9, stability: 0.5, portfolioRisk: 0.8, deliveryRisk: 0.5,
    vendorRisk: 0.4, complianceRisk: 0.3, cyberRisk: 0.3, threatDf5: 0.2, complianceDf6: 0.3,
    strategicDf7: 1.0, sourcingDf8: 0.4, agileDf9: 0.7,
    drivers: ["DF1 Pertumbuhan & Inovasi", "DF7 Peran Strategis TI", "DF9 Adaptasi Agile"],
  },
  APO03: {
    growth: 0.8, innovation: 0.9, stability: 0.6, portfolioRisk: 0.7, deliveryRisk: 0.7,
    vendorRisk: 0.5, complianceRisk: 0.4, cyberRisk: 0.5, threatDf5: 0.4, complianceDf6: 0.4,
    strategicDf7: 0.9, sourcingDf8: 0.5, agileDf9: 0.7,
    drivers: ["DF7 Blueprint Strategis", "DF1 Inovasi Platform Horizontal", "DF9 Agile Architecture"],
  },
  APO04: {
    growth: 0.8, innovation: 1.2, stability: 0.2, portfolioRisk: 0.6, deliveryRisk: 0.5,
    vendorRisk: 0.3, complianceRisk: 0.1, cyberRisk: 0.2, threatDf5: 0.1, complianceDf6: 0.1,
    strategicDf7: 1.0, sourcingDf8: 0.3, agileDf9: 0.8,
    drivers: ["DF1 Diferensiasi Inovasi Produk", "DF7 Strategic IT", "DF9 Eksperimen Agile"],
  },
  APO05: {
    growth: 1.1, innovation: 0.8, stability: 0.5, portfolioRisk: 1.1, deliveryRisk: 0.6,
    vendorRisk: 0.4, complianceRisk: 0.3, cyberRisk: 0.2, threatDf5: 0.1, complianceDf6: 0.3,
    strategicDf7: 0.9, sourcingDf8: 0.4, agileDf9: 0.5,
    drivers: ["DF1 Akuisisi Bisnis", "DF3 Risiko Investasi & P&L", "DF7 Portofolio Strategis"],
  },
  APO06: {
    growth: 0.7, innovation: 0.4, stability: 0.5, portfolioRisk: 1.0, deliveryRisk: 0.5,
    vendorRisk: 0.8, complianceRisk: 0.4, cyberRisk: 0.1, threatDf5: 0.1, complianceDf6: 0.4,
    strategicDf7: 0.6, sourcingDf8: 0.8, agileDf9: 0.2,
    drivers: ["DF3 Risiko Finansial Proyek", "DF8 Revenue/Cost Sharing Mitra", "DF1 Efisiensi Biaya"],
  },
  APO08: {
    growth: 1.0, innovation: 0.7, stability: 0.8, portfolioRisk: 0.6, deliveryRisk: 0.6,
    vendorRisk: 0.4, complianceRisk: 0.5, cyberRisk: 0.2, threatDf5: 0.2, complianceDf6: 0.5,
    strategicDf7: 0.8, sourcingDf8: 0.4, agileDf9: 0.6,
    drivers: ["DF1 Layanan Klien & Instansi", "DF7 Kemitraan Bisnis-TI", "DF6 Regulasi Sektor Publik"],
  },
  APO09: {
    growth: 0.8, innovation: 0.4, stability: 1.0, portfolioRisk: 0.6, deliveryRisk: 0.6,
    vendorRisk: 0.7, complianceRisk: 0.6, cyberRisk: 0.4, threatDf5: 0.3, complianceDf6: 0.6,
    strategicDf7: 0.6, sourcingDf8: 0.8, agileDf9: 0.3,
    drivers: ["DF1 Keandalan SLA Pelanggan", "DF8 Saluran Distribusi & Mitra", "DF6 Kontrak Pemerintah"],
  },
  APO10: {
    growth: 0.6, innovation: 0.5, stability: 0.7, portfolioRisk: 0.5, deliveryRisk: 0.6,
    vendorRisk: 1.2, complianceRisk: 0.7, cyberRisk: 0.6, threatDf5: 0.5, complianceDf6: 0.7,
    strategicDf7: 0.5, sourcingDf8: 1.2, agileDf9: 0.3,
    drivers: ["DF8 Intensitas Mitra/Outsourcing", "DF3 Risiko Pihak Ketiga", "DF6 Kepatuhan PKS/NDA"],
  },
  APO11: {
    growth: 0.6, innovation: 0.6, stability: 1.0, portfolioRisk: 0.4, deliveryRisk: 0.9,
    vendorRisk: 0.4, complianceRisk: 0.6, cyberRisk: 0.5, threatDf5: 0.4, complianceDf6: 0.6,
    strategicDf7: 0.7, sourcingDf8: 0.4, agileDf9: 0.8,
    drivers: ["DF1 Mutu Layanan Digital", "DF3 Risiko Kegagalan Rilis", "DF9 CoE Pengujian Agile"],
  },
  APO12: {
    growth: 0.5, innovation: 0.5, stability: 0.9, portfolioRisk: 0.8, deliveryRisk: 0.7,
    vendorRisk: 0.7, complianceRisk: 1.0, cyberRisk: 1.0, threatDf5: 1.0, complianceDf6: 0.9,
    strategicDf7: 0.8, sourcingDf8: 0.6, agileDf9: 0.4,
    drivers: ["DF5 Lanskap Ancaman Tinggi", "DF3 Risiko Siber & Operasional", "DF6 Kepatuhan"],
  },
  APO14: {
    growth: 0.6, innovation: 0.7, stability: 0.8, portfolioRisk: 0.4, deliveryRisk: 0.4,
    vendorRisk: 0.5, complianceRisk: 1.2, cyberRisk: 0.9, threatDf5: 0.8, complianceDf6: 1.2,
    strategicDf7: 0.8, sourcingDf8: 0.5, agileDf9: 0.4,
    drivers: ["DF6 Kepatuhan UU PDP & Privasi Data", "DF3 Risiko Kebocoran/Kualitas Data", "DF5 Threat"],
  },
  BAI01: {
    growth: 0.8, innovation: 0.7, stability: 0.5, portfolioRisk: 0.9, deliveryRisk: 1.0,
    vendorRisk: 0.5, complianceRisk: 0.3, cyberRisk: 0.2, threatDf5: 0.2, complianceDf6: 0.3,
    strategicDf7: 0.8, sourcingDf8: 0.5, agileDf9: 0.7,
    drivers: ["DF3 Risiko Eksekusi Program/Satgas", "DF1 Peluncuran Produk", "DF9 Koordinasi Lintas Fungsi"],
  },
  BAI02: {
    growth: 0.7, innovation: 0.8, stability: 0.6, portfolioRisk: 0.7, deliveryRisk: 1.0,
    vendorRisk: 0.5, complianceRisk: 0.5, cyberRisk: 0.4, threatDf5: 0.3, complianceDf6: 0.4,
    strategicDf7: 0.7, sourcingDf8: 0.6, agileDf9: 0.9,
    drivers: ["DF3 Akurasi Kebutuhan & Pre-Sales", "DF9 Metode Agile/Hybrid", "DF1 Inovasi Solusi"],
  },
  BAI03: {
    growth: 0.8, innovation: 1.0, stability: 0.7, portfolioRisk: 0.6, deliveryRisk: 1.0,
    vendorRisk: 0.4, complianceRisk: 0.5, cyberRisk: 0.6, threatDf5: 0.5, complianceDf6: 0.5,
    strategicDf7: 0.9, sourcingDf8: 0.4, agileDf9: 1.1,
    drivers: ["DF9 Siklus Build Agile/DevOps", "DF1 Portofolio Digital Signature & Document Seal", "DF3 Risiko Delivery"],
  },
  BAI06: {
    growth: 0.5, innovation: 0.7, stability: 1.0, portfolioRisk: 0.4, deliveryRisk: 1.0,
    vendorRisk: 0.4, complianceRisk: 0.7, cyberRisk: 0.8, threatDf5: 0.7, complianceDf6: 0.7,
    strategicDf7: 0.7, sourcingDf8: 0.4, agileDf9: 1.2,
    drivers: ["DF9 Frekuensi Perubahan Agile Tribe", "DF1 Stabilitas Produksi", "DF5 Keamanan Perubahan"],
  },
  BAI07: {
    growth: 0.5, innovation: 0.6, stability: 1.0, portfolioRisk: 0.4, deliveryRisk: 1.0,
    vendorRisk: 0.4, complianceRisk: 0.6, cyberRisk: 0.6, threatDf5: 0.5, complianceDf6: 0.6,
    strategicDf7: 0.6, sourcingDf8: 0.4, agileDf9: 1.0,
    drivers: ["DF9 Rilis Berkelanjutan & UAT", "DF3 Risiko Defect Produksi", "DF1 Keandalan Layanan"],
  },
  BAI11: {
    growth: 0.8, innovation: 0.6, stability: 0.6, portfolioRisk: 0.8, deliveryRisk: 1.1,
    vendorRisk: 0.6, complianceRisk: 0.4, cyberRisk: 0.2, threatDf5: 0.2, complianceDf6: 0.4,
    strategicDf7: 0.7, sourcingDf8: 0.6, agileDf9: 0.8,
    drivers: ["DF3 Ketepatan Delivery Proyek", "DF1 Ekspansi Klien", "DF8 Integrasi Mitra"],
  },
  DSS01: {
    growth: 0.5, innovation: 0.3, stability: 1.2, portfolioRisk: 0.3, deliveryRisk: 0.5,
    vendorRisk: 0.7, complianceRisk: 0.6, cyberRisk: 0.8, threatDf5: 0.7, complianceDf6: 0.6,
    strategicDf7: 0.7, sourcingDf8: 0.8, agileDf9: 0.4,
    drivers: ["DF1 Ketersediaan & SLA 24/7", "DF8 Pengelolaan Mitra Infrastruktur", "DF5 Ketahanan Operasi"],
  },
  DSS05: {
    growth: 0.4, innovation: 0.5, stability: 1.1, portfolioRisk: 0.4, deliveryRisk: 0.5,
    vendorRisk: 0.8, complianceRisk: 1.1, cyberRisk: 1.3, threatDf5: 1.3, complianceDf6: 1.1,
    strategicDf7: 0.8, sourcingDf8: 0.7, agileDf9: 0.5,
    drivers: ["DF5 Lanskap Ancaman Siber Tinggi", "DF3 Risiko SOC & Hak Akses", "DF6 SMKI ISO 27001"],
  },
  DSS06: {
    growth: 0.4, innovation: 0.4, stability: 1.1, portfolioRisk: 0.4, deliveryRisk: 0.4,
    vendorRisk: 0.5, complianceRisk: 1.2, cyberRisk: 1.2, threatDf5: 1.1, complianceDf6: 1.2,
    strategicDf7: 0.8, sourcingDf8: 0.4, agileDf9: 0.3,
    drivers: ["DF6 Kepatuhan Ketat Infrastruktur PKI/HSM", "DF5 Keamanan Kriptografi", "DF1 Kepercayaan Publik"],
  },
  MEA01: {
    growth: 0.8, innovation: 0.5, stability: 0.8, portfolioRisk: 0.6, deliveryRisk: 0.6,
    vendorRisk: 0.5, complianceRisk: 0.6, cyberRisk: 0.4, threatDf5: 0.3, complianceDf6: 0.6,
    strategicDf7: 0.7, sourcingDf8: 0.5, agileDf9: 0.5,
    drivers: ["DF1 Evaluasi Kinerja Bisnis Digital", "DF3 Pemantauan SLA/KPI", "DF7 Akuntabilitas Direktorat"],
  },
  MEA03: {
    growth: 0.4, innovation: 0.4, stability: 1.0, portfolioRisk: 0.4, deliveryRisk: 0.3,
    vendorRisk: 0.6, complianceRisk: 1.4, cyberRisk: 1.0, threatDf5: 1.0, complianceDf6: 1.4,
    strategicDf7: 0.8, sourcingDf8: 0.5, agileDf9: 0.2,
    drivers: ["DF6 Regulasi Sertifikasi Digital, WebTrust & UU PDP", "DF3 Risiko Kepatuhan Hukum", "DF5 Audit Eksternal"],
  },
};

/**
 * Menghitung Relative Importance (-100 s.d. +100) dan Rekomendasi Target Capability Level (1 s.d. 5)
 * sesuai metodologi ISACA COBIT 2019 Design Guide.
 */
export function computeDesignFactorRecommendations(
  input: DesignFactorsInput,
  objectivesCatalog: Array<{
    objectiveId: string;
    domain: CobitDomain;
    objectiveName: string;
    unitCodes: string[];
  }>
): ObjectiveTargetRecommendation[] {
  // Normalize all DF inputs around neutral baseline (3 for 1..5 scales, 33..50 for % scales)
  const nGrowth = (input.df1GrowthAcquisition - 3) / 2; // -1 .. +1
  const nInnov = (input.df1InnovationDifferentiation - 3) / 2;
  const nCost = (input.df1CostLeadership - 3) / 2;
  const nStab = (input.df1ClientServiceStability - 3) / 2;

  const nPortRisk = (input.df3InvestmentPortfolioRisk - 3) / 2;
  const nDelivRisk = (input.df3ProgramDeliveryRisk - 3) / 2;
  const nVendRisk = (input.df3VendorAllianceRisk - 3) / 2;
  const nCompRisk = (input.df3RegulatoryDataComplianceRisk - 3) / 2;
  const nCyberRisk = (input.df3CyberSecInfrastructureRisk - 3) / 2;

  const nThreat = (input.df5HighThreatPct - 35) / 65; // ~ -0.54 .. +1.0
  const nComp = (input.df6HighCompliancePct - 35) / 65;
  const nStrat = (input.df7StrategicItRole - 3) / 2;
  const nSource = (input.df8OutsourcingAllianceIntensity - 3) / 2;
  const nAgile = (input.df9AgileDevopsAdoption - 3) / 2;

  return objectivesCatalog.map((obj) => {
    const w = OBJECTIVE_WEIGHTS[obj.objectiveId] ?? OBJECTIVE_WEIGHTS.APO01;

    const weightedSum =
      nGrowth * w.growth +
      nInnov * w.innovation +
      nCost * 0.25 +
      nStab * w.stability +
      nPortRisk * w.portfolioRisk +
      nDelivRisk * w.deliveryRisk +
      nVendRisk * w.vendorRisk +
      nCompRisk * w.complianceRisk +
      nCyberRisk * w.cyberRisk +
      nThreat * w.threatDf5 +
      nComp * w.complianceDf6 +
      nStrat * w.strategicDf7 +
      nSource * w.sourcingDf8 +
      nAgile * w.agileDf9;

    const weightTotal =
      w.growth +
      w.innovation +
      0.25 +
      w.stability +
      w.portfolioRisk +
      w.deliveryRisk +
      w.vendorRisk +
      w.complianceRisk +
      w.cyberRisk +
      w.threatDf5 +
      w.complianceDf6 +
      w.strategicDf7 +
      w.sourcingDf8 +
      w.agileDf9;

    // Normalize into ISACA-style Relative Importance (-100 .. +100, shifted slightly positive for high-profile orgs)
    const rawRatio = weightedSum / (weightTotal || 1);
    const relativeImportance = Math.max(
      -100,
      Math.min(100, Math.round(rawRatio * 95 + 12))
    );

    // Map Relative Importance to Official COBIT 2019 Target Capability Level (1..5)
    let recommendedStrategicTarget: TargetCapabilityLevel = 1;
    if (relativeImportance >= 85) {
      recommendedStrategicTarget = 5;
    } else if (relativeImportance >= 65) {
      recommendedStrategicTarget = 4;
    } else if (relativeImportance >= 40) {
      recommendedStrategicTarget = 3;
    } else if (relativeImportance >= 15) {
      recommendedStrategicTarget = 2;
    } else {
      recommendedStrategicTarget = 1;
    }

    // Target Bertahap Tahun 1 (maksimal Level 3 untuk proses teregulasi ketat, Level 2 untuk proses umum)
    const isStrictRegulated = ["MEA03", "DSS06", "DSS05", "APO14", "EDM03"].includes(
      obj.objectiveId
    );
    const recommendedInterimTarget: TargetCapabilityLevel = isStrictRegulated
      ? (Math.min(3, recommendedStrategicTarget) as TargetCapabilityLevel)
      : (Math.min(2, recommendedStrategicTarget) as TargetCapabilityLevel);

    return {
      objectiveId: obj.objectiveId,
      domain: obj.domain,
      objectiveName: obj.objectiveName,
      unitCodes: obj.unitCodes,
      relativeImportance,
      recommendedStrategicTarget,
      recommendedInterimTarget,
      primaryDrivers: w.drivers,
    };
  });
}

/**
 * Menghasilkan Panduan Pertanyaan Wawancara & Checklist Bukti Spesifik untuk Level 2, 3, 4, dan 5
 * sehingga asesor GPO dapat menguji kapabilitas hingga Level 5 (Optimizing) di Interview Workbench.
 */
export function getLevelEvaluationRubric(params: {
  evalLevel: EvaluableLevel;
  objectiveId: string;
  objectiveName: string;
  unitCodeLabel: string;
  basePrompt: string;
  baseStandardText: string;
  baseEvidenceItems: string[];
}): {
  levelTitle: string;
  promptText: string;
  standardText: string;
  evidenceItems: string[];
} {
  const {
    evalLevel,
    objectiveId,
    objectiveName,
    unitCodeLabel,
    basePrompt,
    baseStandardText,
    baseEvidenceItems,
  } = params;

  if (evalLevel === 2) {
    return {
      levelTitle: "Level 2 — Managed (Disiplin Perencanaan, SOP Unit & Bukti Konsisten)",
      promptText: basePrompt,
      standardText: baseStandardText,
      evidenceItems: baseEvidenceItems,
    };
  }

  if (evalLevel === 3) {
    return {
      levelTitle: "Level 3 — Defined (Standarisasi Baku Lintas Divisi & Integrasi Direktorat)",
      promptText: `Pada objektif ${objectiveId} (${objectiveName}), apakah prosedur milik [${unitCodeLabel}] telah dibakukan menjadi standar resmi lintas divisi se-Digital Business Directorate (COM, OPD, STR), memiliki alur serah-terima (handover) antar-unit yang jelas, serta dievaluasi kepatuhannya secara berkala?`,
      standardText: `Establish, tailor, and institutionalize a defined, organization-wide standard process for ${objectiveId} integrated across all relevant divisions with formal process ownership and periodic compliance reviews.`,
      evidenceItems: [
        `SOP / Standar ${objectiveId} yang telah disahkan berlaku lintas divisi di Direktorat Digital Business (bukan sekadar aturan lokal internal unit)`,
        `Matriks RACI & bukti integrasi alur kerja antara [${unitCodeLabel}] dengan departemen terkait lainnya`,
        `Rekaman pelatihan/sosialisasi standar proses serta laporan hasil tinjauan kepatuhan berkala oleh GRC`,
      ],
    };
  }

  if (evalLevel === 4) {
    return {
      levelTitle: "Level 4 — Quantitative (Pengukuran Metrik Statistik, Dashboard Real-Time & Prediktif)",
      promptText: `Apakah kinerja proses ${objectiveId} pada [${unitCodeLabel}] telah dikendalikan secara kuantitatif menggunakan dashboard metrik/KPI real-time, memiliki batas kontrol deviasi terukur (threshold), serta mampu memprediksi potensi kegagalan SLA/risiko berbasis data sebelum insiden terjadi?`,
      standardText: `Manage and control ${objectiveId} quantitatively using statistical/data-driven performance metrics, real-time dashboards, defined variance thresholds, and predictive trend analysis.`,
      evidenceItems: [
        `Dashboard metrik kinerja kuantitatif ${objectiveId} yang terhubung ke sumber data operasional secara real-time/otomatis`,
        `Penetapan target angka kuantitatif, batas toleransi deviasi (upper/lower control limit), & pemicu peringatan dini`,
        `Laporan analisis tren statistik/prediktif kuartalan yang digunakan manajemen untuk pengambilan keputusan berbasis data`,
      ],
    };
  }

  return {
    levelTitle: "Level 5 — Optimizing (Perbaikan Berkelanjutan Proaktif, Otomasi End-to-End & Benchmarking)",
    promptText: `Apakah pelaksanaan ${objectiveId} pada [${unitCodeLabel}] telah memanfaatkan otomasi sistem end-to-end, melakukan benchmarking terhadap praktik terbaik industri/global, serta menjalankan siklus inovasi dan penyempurnaan proses secara proaktif?`,
    standardText: `Continuously optimize and innovate ${objectiveId} through end-to-end automation, industry benchmarking, root-cause prevention, and proactive adaptation to emerging business goals.`,
    evidenceItems: [
      `Bukti implementasi otomasi workflow/kontrol end-to-end pada proses ${objectiveId} yang meminimalkan intervensi manual`,
      `Dokumen benchmarking kapabilitas ${objectiveId} terhadap standar industri terbaik (nasional/internasional)`,
      `Rekaman inisiatif perbaikan berkelanjutan (continuous improvement) terukur yang meningkatkan efisiensi atau menurunkan risiko secara nyata`,
    ],
  };
}
