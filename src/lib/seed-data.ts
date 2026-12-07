import {
  CapaItem,
  CobitDomain,
  FunctionalScopeItem,
  OrgStructureVersionSpec,
  OrgUnitNode,
} from "@/types/cobit";

export const FUNCTIONAL_SCOPES_SEED: FunctionalScopeItem[] = [
  {
    id: "FUNC_EXEC_DIRECTION",
    name: "Arah Strategis Direktorat, Mandat & Selera Risiko",
    description:
      "Pengarahan prinsip tata kelola, pendelegasian wewenang lintas divisi, serta penetapan batas toleransi risiko strategis.",
    cobitObjectives: ["EDM01", "EDM03", "EDM04"],
  },
  {
    id: "FUNC_SME_ADVISORY",
    name: "Telaah Kelayakan Manfaat & Inovasi Pakar (SME)",
    description:
      "Kajian independen kelayakan manfaat investasi bisnis dan evaluasi adopsi inovasi teknologi baru.",
    cobitObjectives: ["EDM02", "APO04"],
  },
  {
    id: "FUNC_CORP_GOV_RISK",
    name: "Kerangka Tata Kelola, Kebijakan, Kepatuhan, Risiko & Etika Digital",
    description:
      "Pengembangan kerangka tata kelola TI, siklus hidup kebijakan/SOP, pemantauan regulasi, manajemen risiko, & etika teknologi.",
    cobitObjectives: ["APO01", "APO12", "MEA03"],
  },
  {
    id: "FUNC_DATA_GOV",
    name: "Tata Kelola Data, Kualitas Data, Privasi & Siklus Hidup Data",
    description:
      "Kebijakan kualitas data, perlindungan data pribadi (UU PDP), klasifikasi keamanan, & manajemen siklus hidup data.",
    cobitObjectives: ["APO14", "MEA03"],
  },
  {
    id: "FUNC_ENT_SALES",
    name: "Akuisisi Akun Enterprise, Saluran Distribusi & Kesepakatan Bisnis",
    description:
      "Pengembangan akun korporat strategis, pengelolaan saluran mitra/reseller, negosiasi kontrak B2B, & analisis P&L Enterprise.",
    cobitObjectives: ["APO05", "APO08", "APO09"],
  },
  {
    id: "FUNC_GOV_SALES",
    name: "Manajemen Akun & Kontrak Sektor Publik",
    description:
      "Pengelolaan relasi instansi publik, keselarasan anggaran & kepatuhan pengadaan, kontrak SLA, & analisis P&L sektor publik.",
    cobitObjectives: ["APO05", "APO08", "APO09", "MEA03"],
  },
  {
    id: "FUNC_MKT_INSIGHT",
    name: "Strategi Pertumbuhan, Analitik Kinerja & Riset Pelanggan",
    description:
      "Perencanaan pemasaran digital, pelaporan kinerja portofolio bagi manajemen, serta riset kepuasan pelanggan.",
    cobitObjectives: ["APO05", "APO08", "MEA01"],
  },
  {
    id: "FUNC_ALLIANCE_PARTNER",
    name: "Kemitraan Strategis, Revenue Sharing & Kontrak Aliansi",
    description:
      "Uji tuntas kelayakan mitra teknologi/bisnis, skema bagi hasil/alokasi biaya, NDA/MoU/PKS, & evaluasi berkala mitra.",
    cobitObjectives: ["APO06", "APO08", "APO10"],
  },
  {
    id: "FUNC_ENT_ARCH",
    name: "Blueprint Enterprise Architecture, Platform Bersama & Seleksi Vendor",
    description:
      "Desain arsitektur enterprise, platform teknologi horizontal, roadmap investasi TI, & seleksi vendor platform.",
    cobitObjectives: ["APO02", "APO03", "APO05", "APO10"],
  },
  {
    id: "FUNC_PROD_PORTFOLIO",
    name: "Rekayasa & Siklus Hidup Produk Digital",
    description:
      "Pengelolaan end-to-end siklus hidup produk SaaS/platform digital mulai dari perencanaan, rilis, evaluasi ROI, hingga pensiun produk.",
    cobitObjectives: ["APO05", "BAI01", "BAI03"],
  },
  {
    id: "FUNC_SOL_DELIVERY",
    name: "Arsitektur Solusi Pre-Sales & Manajemen Delivery Proyek",
    description:
      "Estimasi kapasitas/biaya pre-sales, perancangan solusi integrasi klien, eksekusi delivery proyek, & transisi pasca go-live.",
    cobitObjectives: ["BAI02", "BAI03", "BAI11"],
  },
  {
    id: "FUNC_AGILE_TRIBES",
    name: "Orkestrasi Agile Tribes & Pengendalian Perubahan Rilis",
    description:
      "Penyelarasan OKR Tribe dengan sasaran bisnis, pengelolaan dependensi antar-squad, & disiplin Change Management produksi.",
    cobitObjectives: ["APO02", "BAI06"],
  },
  {
    id: "FUNC_INFRA_SEC_SOC",
    name: "Operasi Cloud, Manajemen Akses, Keamanan SOC & ISO 27001",
    description:
      "Keandalan infrastruktur cloud/jaringan, kontrol hak akses istimewa, pemantauan kerentanan SOC, SLA, & kepatuhan ISO 27001.",
    cobitObjectives: ["APO13", "DSS01", "DSS02", "DSS05"],
  },
  {
    id: "FUNC_PKI_TRUST",
    name: "Layanan Sertifikasi Digital, Kriptografi & Infrastruktur PKI",
    description:
      "Operasional layanan sertifikat digital/tanda tangan elektronik, keamanan modul HSM/PKI, & audit kepatuhan WebTrust/ISO.",
    cobitObjectives: ["DSS05", "DSS06", "MEA03"],
  },
  {
    id: "FUNC_QA_COE",
    name: "Standar Kualitas Perangkat Lunak, Testing CoE & Koordinasi UAT",
    description:
      "Kebijakan mutu aplikasi, pengujian otomatis/fungsional/performansi/keamanan/UX, manajemen defect, & fasilitasi UAT.",
    cobitObjectives: ["APO11", "BAI07"],
  },
];

/**
 * Struktur Organisasi & Piagam Mandat Fungsional (Edisi Publik / Showcase)
 * PT Nusantara Digital Tbk — SK-DIR/010/IX/2026 (1 September 2026)
 */
export const ENTERPRISE_CHARTER_UNITS: OrgUnitNode[] = [
  {
    code: "DIR",
    name: "DIGITAL BUSINESS DIRECTORATE",
    shortName: "Digital Business Directorate",
    unitType: "DIRECTORATE",
    threeLinesRole: "GOVERNING_BODY",
    parentCode: null,
    skepLampiranRef: "Piagam Organisasi Bagian I • Nomor: SK-DIR/010/IX/2026",
    tupoksiItems: [
      "Menetapkan arah strategis, model tata kelola, dan batas toleransi risiko (risk appetite) untuk seluruh portofolio bisnis digital perusahaan.",
      "Mengoordinasikan sinergi eksekusi antara Digital Commercial Division (COM), Digital Product & Cloud Operations Division (OPD), serta Strategy, Architecture & Governance Division (STR).",
      "Mengevaluasi realisasi manfaat investasi digital dan mengesahkan pengecualian risiko strategis berbatas waktu.",
    ],
    riskHighlight:
      "Governing Body (EDM01–EDM04): Memegang akuntabilitas tertinggi atas keselarasan nilai bisnis, optimasi risiko, dan sumber daya digital.",
    functionalScopeIds: ["FUNC_EXEC_DIRECTION"],
    defaultAccountEmail: "director@nusantaradigital.example",
  },
  {
    code: "SME",
    name: "Subject Matter Experts Panel",
    shortName: "Subject Matter Experts",
    unitType: "ADVISORY_GROUP",
    threeLinesRole: "INDEPENDENT_ADVISOR",
    parentCode: "DIR",
    skepLampiranRef: "Piagam Organisasi Bagian I • Nomor: SK-DIR/010/IX/2026",
    tupoksiItems: [
      "Memberikan telaah kelayakan independen atas nilai bisnis, arsitektur, dan model komersial pada inisiatif strategis baru.",
      "Mengevaluasi kematangan teknologi baru (Proof-of-Concept) sebelum diadopsi ke lini produk komersial.",
    ],
    riskHighlight:
      "Independent Advisor (Consulted dalam matriks RACI) untuk mendukung kualitas keputusan investasi Direktorat.",
    functionalScopeIds: ["FUNC_SME_ADVISORY"],
    defaultAccountEmail: "sme@nusantaradigital.example",
  },

  // =========================================================================
  // 1. DIGITAL COMMERCIAL DIVISION (COM)
  // =========================================================================
  {
    code: "COM",
    name: "Digital Commercial Division",
    shortName: "Digital Commercial Division",
    unitType: "DIVISION",
    threeLinesRole: "FIRST_LINE",
    parentCode: "DIR",
    skepLampiranRef: "Piagam Organisasi Bagian II • Nomor: SK-DIR/010/IX/2026",
    tupoksiItems: [
      "Memimpin strategi pertumbuhan pendapatan, akuisisi pelanggan Enterprise & Sektor Publik, analitik pemasaran, serta kemitraan strategis.",
    ],
    riskHighlight:
      "Memastikan seluruh komitmen komersial dan target SLA pelanggan selaras dengan kapasitas rekayasa serta standar arsitektur.",
    functionalScopeIds: [],
    defaultAccountEmail: "com.head@nusantaradigital.example",
  },
  {
    code: "ENT",
    name: "Enterprise Account & Channel Department",
    shortName: "Enterprise Account & Channel Dept",
    unitType: "DEPARTMENT",
    threeLinesRole: "FIRST_LINE",
    parentCode: "COM",
    skepLampiranRef: "Piagam Organisasi Bagian II.A • Nomor: SK-DIR/010/IX/2026",
    tupoksiSectionCode: "A",
    tupoksiItems: [
      "Mengelola akuisisi prospek dan retensi pelanggan korporat utama (Enterprise B2B) berdasarkan target pertumbuhan tahunan.",
      "Mengembangkan dan mengevaluasi kinerja jaringan saluran distribusi resmi (reseller, aggregator, dan agen).",
      "Menyusun proposal komersial, kalkulasi profitabilitas (P&L) proyek, serta kesepakatan tingkat layanan (SLA) korporat bersama tim teknis.",
      "Mengawasi ketertiban administrasi kontrak komersial dan proses penagihan segmen Enterprise.",
    ],
    riskHighlight:
      "Fokus COBIT APO05 & APO09: Validasi kelayakan P&L dan kesiapan kapasitas delivery sebelum kontrak kustomisasi B2B ditandatangani.",
    functionalScopeIds: ["FUNC_ENT_SALES"],
    defaultAccountEmail: "ent@nusantaradigital.example",
  },
  {
    code: "PUB",
    name: "Public Sector Account Department",
    shortName: "Public Sector Account Dept",
    unitType: "DEPARTMENT",
    threeLinesRole: "FIRST_LINE",
    parentCode: "COM",
    skepLampiranRef: "Piagam Organisasi Bagian II.B • Nomor: SK-DIR/010/IX/2026",
    tupoksiSectionCode: "B",
    tupoksiItems: [
      "Mengelola kemitraan layanan transformasi digital dan pemenuhan kebutuhan solusi bagi instansi sektor publik.",
      "Menyelaraskan analisis kebutuhan proyek terhadap siklus anggaran publik, kepatuhan pengadaan, dan ketentuan hukum yang berlaku.",
      "Menjadi titik kontak utama penanganan pertanyaan, eskalasi layanan, dan komunikasi perubahan regulasi bagi klien sektor publik.",
      "Menyusun evaluasi untung-rugi (P&L) dan kelengkapan berita acara penagihan pada segmen sektor publik.",
    ],
    riskHighlight:
      "Fokus COBIT APO08 & APO09: Kepatuhan klausul hukum kontrak publik, ketepatan jadwal implementasi, dan perlindungan data instansi.",
    functionalScopeIds: ["FUNC_GOV_SALES"],
    defaultAccountEmail: "pub@nusantaradigital.example",
  },
  {
    code: "MKT",
    name: "Growth Marketing & Performance Insight Department",
    shortName: "Growth Marketing & Insight Dept",
    unitType: "DEPARTMENT",
    threeLinesRole: "FIRST_LINE",
    parentCode: "COM",
    skepLampiranRef: "Piagam Organisasi Bagian II.C • Nomor: SK-DIR/010/IX/2026",
    tupoksiSectionCode: "C",
    tupoksiItems: [
      "Merancang strategi pemasaran digital, kampanye akuisisi pasar, dan komunikasi proposisi nilai produk.",
      "Menyusun dashboard dan laporan berkala evaluasi kinerja komersial bisnis digital sebagai bahan keputusan manajemen.",
      "Melaksanakan survei kepuasan pelanggan (CSAT/NPS) dan riset pasar untuk menghasilkan rekomendasi pengembangan fitur produk.",
    ],
    riskHighlight:
      "Fokus COBIT MEA01 & APO08: Akurasi pelaporan metrik kinerja komersial dan tata kelola privasi data responden riset pelanggan.",
    functionalScopeIds: ["FUNC_MKT_INSIGHT"],
    defaultAccountEmail: "mkt@nusantaradigital.example",
  },
  {
    code: "PRT",
    name: "Strategic Partnerships & Alliances Department",
    shortName: "Strategic Partnerships Dept",
    unitType: "DEPARTMENT",
    threeLinesRole: "FIRST_LINE",
    parentCode: "COM",
    skepLampiranRef: "Piagam Organisasi Bagian II.D • Nomor: SK-DIR/010/IX/2026",
    tupoksiSectionCode: "D",
    tupoksiItems: [
      "Mengidentifikasi peluang sinergi ekosistem dan melakukan uji tuntas (due diligence) kelayakan calon mitra strategis.",
      "Merumuskan model komersial kemitraan termasuk skema alokasi biaya (cost allocation) dan bagi hasil (revenue sharing).",
      "Menyusun dokumen hukum kemitraan (NDA, MoU, dan Perjanjian Kerja Sama) bersama fungsi legal sesuai regulasi.",
      "Mengevaluasi kinerja aliansi dan kepatuhan pemenuhan komitmen mitra secara berkala.",
    ],
    riskHighlight:
      "Fokus COBIT APO10 & APO06: Standarisasi evaluasi risiko pihak ketiga, kejelasan pembagian tanggung jawab keamanan, dan transparansi bagi hasil.",
    functionalScopeIds: ["FUNC_ALLIANCE_PARTNER"],
    defaultAccountEmail: "prt@nusantaradigital.example",
  },

  // =========================================================================
  // 2. DIGITAL PRODUCT & CLOUD OPERATIONS DIVISION (OPD)
  // =========================================================================
  {
    code: "OPD",
    name: "Digital Product & Cloud Operations Division",
    shortName: "Product & Cloud Ops Division",
    unitType: "DIVISION",
    threeLinesRole: "FIRST_LINE",
    parentCode: "DIR",
    skepLampiranRef: "Piagam Organisasi Bagian III • Nomor: SK-DIR/010/IX/2026",
    tupoksiItems: [
      "Memimpin rekayasa produk platform, orkestrasi Agile Tribes, penyampaian proyek integrasi, serta keandalan operasi cloud dan keamanan siber.",
    ],
    riskHighlight:
      "Menjaga keseimbangan kecepatan rilis fitur Agile dengan stabilitas produksi 24/7 dan keamanan informasi ISO 27001.",
    functionalScopeIds: [],
    defaultAccountEmail: "opd.head@nusantaradigital.example",
  },
  {
    code: "SEC",
    name: "Cloud Operations & Cyber Security Department",
    shortName: "Cloud Ops & Security Dept",
    unitType: "DEPARTMENT",
    threeLinesRole: "FIRST_LINE",
    parentCode: "OPD",
    skepLampiranRef: "Piagam Organisasi Bagian III.A • Nomor: SK-DIR/010/IX/2026",
    tupoksiSectionCode: "A",
    tupoksiItems: [
      "Mengelola keandalan infrastruktur cloud/on-premise, jaringan, administrasi sistem, dan pengelolaan hak akses istimewa (privileged access).",
      "Menjalankan pemantauan keamanan layanan 24/7, manajemen kerentanan, respon insiden siber, serta evaluasi mitra SOC.",
      "Memantau pencapaian SLA ketersediaan layanan produksi, kapasitas infrastruktur, dan penanganan eskalasi insiden teknis pelanggan.",
      "Mengelola kepatuhan operasional Sistem Manajemen Keamanan Informasi berbasis standar ISO/IEC 27001.",
    ],
    riskHighlight:
      "Fokus COBIT DSS01 & DSS05: Disiplin User Access Review kuartalan, manajemen patch/kerentanan, SLA mitra SOC, dan kontrol ISO 27001.",
    functionalScopeIds: ["FUNC_INFRA_SEC_SOC"],
    defaultAccountEmail: "sec@nusantaradigital.example",
  },
  {
    code: "DEV",
    name: "Digital Product Engineering Department",
    shortName: "Digital Product Engineering Dept",
    unitType: "DEPARTMENT",
    threeLinesRole: "FIRST_LINE",
    parentCode: "OPD",
    skepLampiranRef: "Piagam Organisasi Bagian III.B • Nomor: SK-DIR/010/IX/2026",
    tupoksiSectionCode: "B",
    tupoksiItems: [
      "Mengelola siklus hidup portofolio produk inti (Digital Signature API, Document Seal Platform, Data & Graph Analytics, serta Digital Identity) dari konsepsi hingga pensiun produk.",
      "Menerapkan standar rekayasa perangkat lunak aman (Secure SDLC), code review, dan dokumentasi rilis.",
      "Mengevaluasi metrik adopsi fitur, retensi pengguna, dan tingkat pengembalian investasi (ROI) per lini produk.",
      "Menyiapkan pembentukan tim lintas fungsi (task force) untuk peluncuran produk strategis.",
    ],
    riskHighlight:
      "Fokus COBIT BAI03 & BAI01: Standarisasi siklus hidup produk, keamanan kode sumber, dan tata kelola tim lintas fungsi.",
    functionalScopeIds: ["FUNC_PROD_PORTFOLIO"],
    defaultAccountEmail: "dev@nusantaradigital.example",
  },
  {
    code: "DLV",
    name: "Solution Architecture & Delivery Department",
    shortName: "Solution Delivery Dept",
    unitType: "DEPARTMENT",
    threeLinesRole: "FIRST_LINE",
    parentCode: "OPD",
    skepLampiranRef: "Piagam Organisasi Bagian III.C • Nomor: SK-DIR/010/IX/2026",
    tupoksiSectionCode: "C",
    tupoksiItems: [
      "Memberikan dukungan teknis pre-sales serta menyusun estimasi kebutuhan sumber daya, jadwal, dan biaya implementasi proyek.",
      "Merancang arsitektur solusi integrasi pelanggan yang mengacu pada standar Enterprise Architecture perusahaan.",
      "Mengelola eksekusi proyek implementasi solusi tepat waktu serta memfasilitasi serah terima operasi (handover) dan dukungan pasca go-live.",
    ],
    riskHighlight:
      "Fokus COBIT BAI02 & BAI11: Akurasi estimasi pre-sales, kepatuhan desain solusi terhadap blueprint ARC, dan kelengkapan BAST operasi.",
    functionalScopeIds: ["FUNC_SOL_DELIVERY"],
    defaultAccountEmail: "dlv@nusantaradigital.example",
  },
  {
    code: "TRB",
    name: "Agile Product Tribes",
    shortName: "Agile Product Tribes",
    unitType: "AGILE_TRIBE",
    threeLinesRole: "FIRST_LINE",
    parentCode: "OPD",
    skepLampiranRef: "Piagam Organisasi Bagian III.D • Nomor: SK-DIR/010/IX/2026",
    tupoksiSectionCode: "D",
    tupoksiItems: [
      "Menyelaraskan sasaran kuartalan (OKR) seluruh squad lintas fungsi dengan target strategis Direktorat Digital Business.",
      "Mengelola ketergantungan teknis antar-Tribe serta memastikan setiap perubahan produksi mematuhi prosedur Change Management.",
      "Melakukan evaluasi retrospektif dan adaptasi backlog produk secara berkelanjutan.",
    ],
    riskHighlight:
      "Fokus COBIT BAI06 & APO02: Mencegah bypass hotfix produksi tanpa tiket persetujuan perubahan dan rencana rollback.",
    functionalScopeIds: ["FUNC_AGILE_TRIBES"],
    defaultAccountEmail: "trb@nusantaradigital.example",
  },

  // =========================================================================
  // 3. STRATEGY, ARCHITECTURE & GOVERNANCE DIVISION (STR)
  // =========================================================================
  {
    code: "STR",
    name: "Strategy, Architecture & Governance Division",
    shortName: "Strategy, Arch & Governance Div.",
    unitType: "DIVISION",
    threeLinesRole: "SECOND_LINE_VERIFIER",
    parentCode: "DIR",
    skepLampiranRef: "Piagam Organisasi Bagian IV • Nomor: SK-DIR/010/IX/2026",
    tupoksiItems: [
      "Menaungi tanggung jawab tata kelola & kebijakan TI (GRC), arsitektur enterprise (ARC), layanan sertifikasi digital (PKI), serta rekayasa pengujian kualitas (QAE).",
    ],
    riskHighlight:
      "Menjadi jangkar pengarah standar, kepatuhan regulasi, manajemen risiko, dan penjaminan mutu rilis produk digital.",
    functionalScopeIds: [],
    defaultAccountEmail: "str.head@nusantaradigital.example",
  },
  {
    code: "GRC",
    name: "IT Governance, Risk & Policy Department",
    shortName: "IT Governance, Risk & Policy Dept",
    unitType: "DEPARTMENT",
    threeLinesRole: "SECOND_LINE_OPERATOR",
    parentCode: "STR",
    skepLampiranRef: "Piagam Organisasi Bagian IV.A • Nomor: SK-DIR/010/IX/2026",
    tupoksiSectionCode: "A",
    tupoksiItems: [
      "Mengembangkan dan memelihara kerangka tata kelola TI berbasis COBIT 2019 yang mencakup kebijakan operasional, manajemen risiko, kepatuhan regulasi, dan etika teknologi.",
      "Memimpin penyusunan, sosialisasi, dan evaluasi kepatuhan SOP di seluruh departemen bisnis digital.",
      "Mengelola Risk Register Direktorat secara kuartalan serta memantau tindak lanjut perbaikan temuan audit/asesmen (CAPA).",
      "Menetapkan kebijakan tata kelola data, standar kualitas data, perlindungan privasi (UU PDP), dan manajemen siklus hidup data bersama para Data Steward.",
    ],
    riskHighlight:
      "Penanggung Jawab Utama & Operator Sistem Governin (APO01, APO12, APO14, MEA03): Memegang otoritas penuh verifikasi wawancara dan penutupan CAPA.",
    functionalScopeIds: ["FUNC_CORP_GOV_RISK", "FUNC_DATA_GOV"],
    defaultAccountEmail: "grc@nusantaradigital.example",
  },
  {
    code: "ARC",
    name: "Enterprise Planning & Architecture Department",
    shortName: "Planning & Architecture Dept",
    unitType: "DEPARTMENT",
    threeLinesRole: "SECOND_LINE_VERIFIER",
    parentCode: "STR",
    skepLampiranRef: "Piagam Organisasi Bagian IV.B • Nomor: SK-DIR/010/IX/2026",
    tupoksiSectionCode: "B",
    tupoksiItems: [
      "Menyusun Blueprint Enterprise Architecture serta standar komponen/platform teknologi horizontal lintas produk.",
      "Mengelola peta jalan (roadmap) teknologi jangka pendek dan panjang serta memprioritaskan portofolio investasi teknologi.",
      "Melaksanakan evaluasi kelayakan teknis dan seleksi vendor platform teknologi beserta mitigasi risiko integrasinya.",
    ],
    riskHighlight:
      "Fokus COBIT APO03 & APO02: Penjaga Architecture Gate agar solusi proyek tidak menciptakan silo teknologi.",
    functionalScopeIds: ["FUNC_ENT_ARCH"],
    defaultAccountEmail: "arc@nusantaradigital.example",
  },
  {
    code: "PKI",
    name: "Digital Trust & Certificate Services Department",
    shortName: "Digital Trust & PKI Dept",
    unitType: "DEPARTMENT",
    threeLinesRole: "FIRST_LINE",
    parentCode: "STR",
    skepLampiranRef: "Piagam Organisasi Bagian IV.C • Nomor: SK-DIR/010/IX/2026",
    tupoksiSectionCode: "C",
    tupoksiItems: [
      "Menyelenggarakan operasional layanan Otoritas Sertifikat Digital (Certificate Authority) sesuai regulasi nasional dan standar audit WebTrust/ISO.",
      "Mengelola kebijakan Certification Practice Statement (CPS), ketersediaan layanan kriptografi, dan prosedur Key Ceremony modul HSM.",
      "Meninjau, menyetujui, dan memitigasi risiko keamanan pada seluruh desain serta pemeliharaan Infrastruktur Kunci Publik (PKI).",
    ],
    riskHighlight:
      "Fokus COBIT MEA03 & DSS06: Kepatuhan regulasi eksternal ketat, integritas kunci kriptografi HSM, dan kontrol perubahan sistem PKI.",
    functionalScopeIds: ["FUNC_PKI_TRUST"],
    defaultAccountEmail: "pki@nusantaradigital.example",
  },
  {
    code: "QAE",
    name: "Quality Assurance & Test Engineering Department",
    shortName: "Quality Assurance Dept",
    unitType: "DEPARTMENT",
    threeLinesRole: "FIRST_LINE",
    parentCode: "STR",
    skepLampiranRef: "Piagam Organisasi Bagian IV.D • Nomor: SK-DIR/010/IX/2026",
    tupoksiSectionCode: "D",
    tupoksiItems: [
      "Menetapkan kebijakan, metodologi, standar mutu rilis, dan pelaporan metrik kualitas perangkat lunak.",
      "Mengoperasikan Center of Excellence pengujian fungsional, otomasi regresi, uji beban/performansi, keamanan aplikasi, dan usability/UX.",
      "Mengelola pelacakan resolusi cacat perangkat lunak (defect management) serta memfasilitasi pelaksanaan User Acceptance Testing (UAT).",
    ],
    riskHighlight:
      "Fokus COBIT APO11 & BAI07: Disiplin exit-criteria pengujian solusi dan ketuntasan resolusi defect sebelum rilis produksi.",
    functionalScopeIds: ["FUNC_QA_COE"],
    defaultAccountEmail: "qae@nusantaradigital.example",
  },
];

export const INITIAL_SKEP_VERSIONS: OrgStructureVersionSpec[] = [
  {
    id: "sk-dir-010-ix-2026",
    skepNumber: "SK-DIR/010/IX/2026",
    title: "Struktur Organisasi PT Nusantara Digital Tbk — Digital Business Directorate",
    effectiveDate: "2026-09-01",
    status: "ACTIVE",
    units: ENTERPRISE_CHARTER_UNITS,
  },
];

export const ORG_UNITS_SEED = ENTERPRISE_CHARTER_UNITS;

export interface GuidedQuestionSeed {
  activityId: string;
  objectiveId: string;
  domain: CobitDomain;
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
  evidenceChecklist: string;
  evidenceItems: string[];
  sampleClaimScore: number;
  sampleDesignScore: number;
  sampleExecutionScore: number;
}

export const GUIDED_QUESTIONS_SEED: GuidedQuestionSeed[] = [
  // ================= DIR: DIGITAL BUSINESS DIRECTORATE =================
  {
    activityId: "EDM01.02.A1",
    objectiveId: "EDM01",
    domain: "EDM",
    objectiveName: "Ensured Governance Framework Setting & Maintenance",
    practiceId: "EDM01.02",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_EXEC_DIRECTION",
    targetOrgCodes: ["DIR"],
    respondentRoleLabel: "Digital Business Directorate (DIR)",
    respondentQuote:
      "Arahan strategis dibahas rutin di rapat komite pimpinan bersama para VP Divisi COM, OPD, dan STR.",
    standardText:
      "Direct the establishment of governance principles, decision-making models, and authority levels across digital units.",
    translatedPrompt:
      "Apakah Direktorat telah menetapkan matriks pendelegasian wewenang (RACI/DoA) tertulis antara Divisi Komersial (COM), Produk & Operasi (OPD), serta Strategi & Tata Kelola (STR)?",
    evidenceChecklist:
      "SK Pendelegasian Wewenang, Piagam Tata Kelola Digital, & Notulensi Rapat Komite Pengarah.",
    evidenceItems: [
      "Matriks RACI / Kewenangan Keputusan lintas 3 Divisi (COM, OPD, STR) yang telah disahkan",
      "Piagam Tata Kelola Bisnis Digital yang selaras dengan tata kelola perusahaan",
      "Rekaman evaluasi berkala efektivitas tata kelola oleh pimpinan Direktorat",
    ],
    sampleClaimScore: 75,
    sampleDesignScore: 50,
    sampleExecutionScore: 40,
  },
  {
    activityId: "EDM03.02.A1",
    objectiveId: "EDM03",
    domain: "EDM",
    objectiveName: "Ensured Risk Optimization",
    practiceId: "EDM03.02",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_EXEC_DIRECTION",
    targetOrgCodes: ["DIR"],
    respondentRoleLabel: "Digital Business Directorate (DIR)",
    respondentQuote:
      "Proyek berisiko tinggi selalu dieskalasi ke Direktur, namun ambang batas risk appetite kuantitatif sedang diformalkan bersama tim GRC.",
    standardText:
      "Direct the definition of IT and digital business risk appetite thresholds and approve high-impact risk waivers.",
    translatedPrompt:
      "Apakah Direktorat telah menetapkan batas toleransi risiko (risk appetite) tertulis serta mewajibkan persetujuan Risk Waiver resmi apabila terdapat rilis mendesak yang melompati kontrol standar?",
    evidenceChecklist:
      "Dokumen Penetapan Risk Appetite & Arsip Persetujuan Digital Risk Waiver.",
    evidenceItems: [
      "Parameter batas toleransi risiko (Risk Appetite & Risk Tolerance) tertulis",
      "Prosedur eskalasi risiko kritis dari departemen GRC ke Direktur",
      "Rekaman persetujuan atau penolakan Risk Waiver berbatas waktu",
    ],
    sampleClaimScore: 70,
    sampleDesignScore: 45,
    sampleExecutionScore: 38,
  },

  // ================= SME: SUBJECT MATTER EXPERTS PANEL =================
  {
    activityId: "EDM02.02.A1",
    objectiveId: "EDM02",
    domain: "EDM",
    objectiveName: "Ensured Benefits Delivery",
    practiceId: "EDM02.02",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_SME_ADVISORY",
    targetOrgCodes: ["SME"],
    respondentRoleLabel: "Subject Matter Experts Panel (SME)",
    respondentQuote:
      "Kami menyusun telaah kelayakan untuk inisiatif investasi utama, meski evaluasi realisasi manfaat pasca go-live belum seluruhnya terjadwal.",
    standardText:
      "Provide independent expert review on value proposition, investment feasibility, and benefit realization of strategic initiatives.",
    translatedPrompt:
      "Apakah panel SME melakukan kajian kelayakan independen atas target manfaat bisnis dan kelayakan investasi sebelum inisiatif strategis disetujui Direktorat?",
    evidenceChecklist:
      "Nota Kajian Kelayakan SME, Evaluasi Value Proposition, & Rekomendasi Komite Investasi.",
    evidenceItems: [
      "Minimal 3 sampel nota kajian kelayakan tertulis SME atas inisiatif strategis",
      "Kriteria penilaian manfaat bisnis dan kelayakan arsitektur/komersial",
      "Catatan tindak lanjut rekomendasi SME pada keputusan investasi",
    ],
    sampleClaimScore: 74,
    sampleDesignScore: 50,
    sampleExecutionScore: 42,
  },
  {
    activityId: "APO04.03.A1",
    objectiveId: "APO04",
    domain: "APO",
    objectiveName: "Managed Innovation",
    practiceId: "APO04.03",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_SME_ADVISORY",
    targetOrgCodes: ["SME"],
    respondentRoleLabel: "Subject Matter Experts Panel (SME)",
    respondentQuote:
      "Eksplorasi teknologi AI, analitik graf, dan kriptografi modern rutin diuji bersama tim arsitektur dan rekayasa produk.",
    standardText:
      "Monitor emerging technologies and evaluate proof-of-concept feasibility to guide digital product innovation.",
    translatedPrompt:
      "Apakah terdapat mekanisme terstruktur bagi SME bersama unit terkait untuk mengevaluasi tren teknologi baru, menguji Proof-of-Concept (PoC), dan menilai risikonya sebelum diadopsi?",
    evidenceChecklist:
      "Kajian Tren Teknologi, Laporan Evaluasi PoC, & Rekomendasi Adopsi Inovasi.",
    evidenceItems: [
      "Dokumen telaah teknologi baru yang relevan dengan lini bisnis perusahaan",
      "Parameter keberhasilan dan laporan hasil uji coba Proof-of-Concept (PoC)",
      "Rekomendasi tertulis kesiapan adopsi inovasi kepada unit ARC dan DEV",
    ],
    sampleClaimScore: 76,
    sampleDesignScore: 55,
    sampleExecutionScore: 45,
  },

  // ================= GRC: IT GOVERNANCE, RISK & POLICY DEPARTMENT =================
  {
    activityId: "APO01.04.A1",
    objectiveId: "APO01",
    domain: "APO",
    objectiveName: "Managed I&T Management Framework",
    practiceId: "APO01.04",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_CORP_GOV_RISK",
    targetOrgCodes: ["GRC"],
    respondentRoleLabel: "IT Governance, Risk & Policy Department (GRC)",
    respondentQuote:
      "Katalog SOP inti sedang ditertibkan bertahap, namun konfirmasi kepatuhan baca dari tiap unit kerja masih terus dilengkapi.",
    standardText:
      "Communicate and maintain a coherent set of policies, standards, and ethical guidelines across digital business units.",
    translatedPrompt:
      "Apakah kebijakan tata kelola, SOP operasional, dan pedoman etika teknologi yang disusun GRC telah disosialisasikan secara efektif serta memiliki bukti kepatuhan dari seluruh departemen?",
    evidenceChecklist:
      "Katalog Master Kebijakan & SOP, Pedoman Etika Teknologi, & Bukti Attestation Unit.",
    evidenceItems: [
      "Katalog Kebijakan & SOP yang terpetakan ke kontrol COBIT 2019",
      "Pedoman etika penggunaan data dan pengembangan teknologi",
      "Rekaman sosialisasi dan tanda terima baca (attestation) seluruh departemen",
    ],
    sampleClaimScore: 78,
    sampleDesignScore: 65,
    sampleExecutionScore: 48,
  },
  {
    activityId: "APO12.02.A1",
    objectiveId: "APO12",
    domain: "APO",
    objectiveName: "Managed Risk",
    practiceId: "APO12.02",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_CORP_GOV_RISK",
    targetOrgCodes: ["GRC"],
    respondentRoleLabel: "IT Governance, Risk & Policy Department (GRC)",
    respondentQuote:
      "Risk Register Direktorat sudah berjalan, namun disiplin pembaruan progres mitigasi kuartalan dari tiap pemilik risiko masih ditingkatkan.",
    standardText:
      "Identify, analyze, and maintain a comprehensive risk profile for digital operations, data handling, and technology solutions.",
    translatedPrompt:
      "Apakah identifikasi dan penilaian risiko operasional TI, penanganan data, serta solusi teknologi telah dikelola dalam Risk Register aktif yang diperbarui setiap kuartal?",
    evidenceChecklist:
      "Risk Register Direktorat, Kertas Kerja Asesmen Risiko Proyek, & Laporan Mitigasi Kuartalan.",
    evidenceItems: [
      "Risk Register aktif mencakup risiko operasional, privasi data, dan integrasi teknologi",
      "Metodologi skoring dampak dan kemungkinan risiko yang baku",
      "Rekaman pemantauan rencana mitigasi risiko per kuartal bersama pemilik risiko",
    ],
    sampleClaimScore: 76,
    sampleDesignScore: 62,
    sampleExecutionScore: 44,
  },
  {
    activityId: "APO14.02.A1",
    objectiveId: "APO14",
    domain: "APO",
    objectiveName: "Managed Data",
    practiceId: "APO14.02",
    capabilityLevel: 2,
    targetLevel: 3,
    functionalScopeId: "FUNC_DATA_GOV",
    targetOrgCodes: ["GRC"],
    respondentRoleLabel: "IT Governance, Risk & Policy Department (GRC)",
    respondentQuote:
      "Kebijakan perlindungan data pribadi dan klasifikasi data telah disusun, namun penerapan retensi otomatis masih bertahap.",
    standardText:
      "Define and maintain data governance policies covering data quality, privacy, security, integrity, and data life cycle management.",
    translatedPrompt:
      "Apakah kebijakan tata kelola data, standar kualitas data, perlindungan privasi (UU PDP), klasifikasi keamanan, dan siklus hidup data telah diterapkan bersama para Data Steward?",
    evidenceChecklist:
      "Kebijakan Data Governance & Privasi (UU PDP), Matriks Klasifikasi Data, & Log Retensi Data.",
    evidenceItems: [
      "Kebijakan Tata Kelola Data, Kualitas Data, dan Privasi selaras UU PDP",
      "Penetapan Data Owner / Data Steward pada setiap lini produk digital",
      "Prosedur dan bukti pelaksanaan retensi hingga penghapusan/pengarsipan data",
    ],
    sampleClaimScore: 74,
    sampleDesignScore: 55,
    sampleExecutionScore: 36,
  },

  // ================= ARC: ENTERPRISE PLANNING & ARCHITECTURE =================
  {
    activityId: "APO03.03.A1",
    objectiveId: "APO03",
    domain: "APO",
    objectiveName: "Managed Enterprise Architecture",
    practiceId: "APO03.03",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_ENT_ARCH",
    targetOrgCodes: ["ARC"],
    respondentRoleLabel: "Enterprise Planning & Architecture Department (ARC)",
    respondentQuote:
      "Blueprint arsitektur dan standar komponen bersama sedang dikonsolidasikan agar setiap proyek baru tidak membangun stack terpisah.",
    standardText:
      "Establish enterprise digital architecture blueprints and shared horizontal technology platforms guiding development and integration.",
    translatedPrompt:
      "Apakah ARC telah menetapkan Blueprint Enterprise Architecture serta standar platform teknologi bersama yang wajib dipatuhi oleh seluruh proyek pengembangan dan integrasi?",
    evidenceChecklist:
      "Blueprint Enterprise Architecture, Standar Platform Horizontal, & Bukti Architecture Review Sign-off.",
    evidenceItems: [
      "Dokumen Blueprint Enterprise Architecture yang berlaku aktif",
      "Standar komponen dan platform teknologi bersama (API Gateway, IAM, Logging)",
      "Rekaman Architecture Review sebelum desain solusi proyek masuk tahap build",
    ],
    sampleClaimScore: 77,
    sampleDesignScore: 55,
    sampleExecutionScore: 40,
  },
  {
    activityId: "APO02.04.A1",
    objectiveId: "APO02",
    domain: "APO",
    objectiveName: "Managed Strategy & Technology Roadmap",
    practiceId: "APO02.04",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_ENT_ARCH",
    targetOrgCodes: ["ARC"],
    respondentRoleLabel: "Enterprise Planning & Architecture Department (ARC)",
    respondentQuote:
      "Roadmap teknologi multi-tahun telah disusun, tetapi prioritasnya terkadang bergeser ketika muncul permintaan kustomisasi mendadak.",
    standardText:
      "Create and maintain technology roadmaps, prioritize technology investments, and govern platform vendor selection.",
    translatedPrompt:
      "Apakah roadmap teknologi jangka pendek/panjang, penentuan prioritas investasi TI, serta proses seleksi vendor platform teknologi telah dilengkapi analisis risiko integrasi?",
    evidenceChecklist:
      "Roadmap Teknologi Multi-Tahun, Matriks Prioritas Investasi TI, & Kajian Seleksi Vendor Platform.",
    evidenceItems: [
      "Dokumen Roadmap Teknologi jangka pendek dan jangka panjang yang disahkan",
      "Kriteria dan berita acara penentuan prioritas inisiatif investasi teknologi",
      "Kajian teknis pemilihan vendor platform beserta rencana mitigasi risiko integrasi",
    ],
    sampleClaimScore: 75,
    sampleDesignScore: 52,
    sampleExecutionScore: 42,
  },

  // ================= PKI: DIGITAL TRUST & CERTIFICATE SERVICES =================
  {
    activityId: "MEA03.02.A1",
    objectiveId: "MEA03",
    domain: "MEA",
    objectiveName: "Managed Compliance with External Requirements (PKI/CA)",
    practiceId: "MEA03.02",
    capabilityLevel: 3,
    targetLevel: 3,
    functionalScopeId: "FUNC_PKI_TRUST",
    targetOrgCodes: ["PKI"],
    respondentRoleLabel: "Digital Trust & Certificate Services Department (PKI)",
    respondentQuote:
      "Operasional layanan sertifikat digital diaudit secara rutin mengacu pada regulasi penyelenggara sertifikasi elektronik dan standar WebTrust/ISO.",
    standardText:
      "Ensure continuous compliance of Certificate Authority and digital signature services with national and international PKI standards.",
    translatedPrompt:
      "Apakah penyelenggaraan layanan Sertifikasi Digital telah mematuhi seluruh regulasi otoritas sertifikat nasional maupun standar audit internasional (WebTrust / ISO 27001) tanpa temuan mayor?",
    evidenceChecklist:
      "Dokumen Certification Practice Statement (CPS), Matriks Kepatuhan Regulasi, & Laporan Audit Independen.",
    evidenceItems: [
      "Dokumen Certification Practice Statement (CPS) terbaru yang disahkan",
      "Bukti pemenuhan regulasi penyelenggara sertifikasi elektronik nasional",
      "Laporan audit kepatuhan eksternal (WebTrust / ISO 27001) tanpa temuan mayor terbuka",
    ],
    sampleClaimScore: 90,
    sampleDesignScore: 92,
    sampleExecutionScore: 87,
  },
  {
    activityId: "DSS06.03.A1",
    objectiveId: "DSS06",
    domain: "DSS",
    objectiveName: "Managed Business Process Controls (PKI & HSM)",
    practiceId: "DSS06.03",
    capabilityLevel: 3,
    targetLevel: 3,
    functionalScopeId: "FUNC_PKI_TRUST",
    targetOrgCodes: ["PKI"],
    respondentRoleLabel: "Digital Trust & Certificate Services Department (PKI)",
    respondentQuote:
      "Seluruh siklus hidup kunci kriptografi HSM, Key Ceremony, dan pemeliharaan infrastruktur PKI dikendalikan dengan dual-control ketat.",
    standardText:
      "Formulate, monitor, review, and approve all aspects of Public Key Infrastructure (PKI/HSM) design, key ceremony, and availability.",
    translatedPrompt:
      "Apakah pengawasan ketersediaan layanan, pelaksanaan Key Ceremony HSM dengan dual-control, serta persetujuan atas desain dan pemeliharaan sistem PKI dijalankan secara konsisten?",
    evidenceChecklist:
      "Berita Acara Key Ceremony HSM, Persetujuan Perubahan Sistem PKI, & Laporan Ketersediaan Layanan CA.",
    evidenceItems: [
      "Berita acara dan rekaman saksi Key Ceremony HSM dengan pemisahan wewenang (dual-control)",
      "Dokumen tinjauan dan persetujuan resmi atas desain serta pemeliharaan sistem PKI",
      "Daftar identifikasi risiko layanan sertifikat digital dan laporan SLA ketersediaan",
    ],
    sampleClaimScore: 88,
    sampleDesignScore: 90,
    sampleExecutionScore: 86,
  },

  // ================= QAE: QUALITY ASSURANCE & TEST ENGINEERING =================
  {
    activityId: "APO11.02.A1",
    objectiveId: "APO11",
    domain: "APO",
    objectiveName: "Managed Quality Standards & Metrics",
    practiceId: "APO11.02",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_QA_COE",
    targetOrgCodes: ["QAE"],
    respondentRoleLabel: "Quality Assurance & Test Engineering Department (QAE)",
    respondentQuote:
      "Standar mutu rilis aplikasi dan metrik defect density sudah ditetapkan serta dilaporkan berkala pada setiap siklus rilis.",
    standardText:
      "Establish and maintain quality assurance policies, methodologies, application quality standards, and quality metrics reporting.",
    translatedPrompt:
      "Apakah kebijakan QA, metodologi pengujian, standar kelulusan kualitas aplikasi, serta pelaporan metrik kualitas telah ditetapkan dan dijalankan secara konsisten?",
    evidenceChecklist:
      "Kebijakan & Metodologi QA, Standar Exit-Criteria Kualitas Rilis, & Laporan Metrik Kualitas.",
    evidenceItems: [
      "Dokumen Kebijakan, Strategi, dan Metodologi Quality Assurance",
      "Standar kualitas rilis aplikasi (exit criteria) yang wajib dipenuhi sebelum deployment",
      "Laporan berkala metrik kualitas perangkat lunak dan tren defect per produk",
    ],
    sampleClaimScore: 82,
    sampleDesignScore: 74,
    sampleExecutionScore: 60,
  },
  {
    activityId: "BAI07.05.A1",
    objectiveId: "BAI07",
    domain: "BAI",
    objectiveName: "Managed IT Change Acceptance & Testing CoE",
    practiceId: "BAI07.05",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_QA_COE",
    targetOrgCodes: ["QAE"],
    respondentRoleLabel: "Quality Assurance & Test Engineering Department (QAE)",
    respondentQuote:
      "Tim QAE menjalankan uji fungsional, beban performansi, keamanan aplikasi, dan UX, meski terkadang jadwal rilis komersial sangat padat.",
    standardText:
      "Execute comprehensive software testing CoE (functional, performance, security, usability/UX), defect tracking, and UAT sign-off.",
    translatedPrompt:
      "Apakah seluruh rilis produk digital telah melewati pengujian komprehensif (fungsional, performansi, keamanan aplikasi, usability/UX), pelacakan resolusi defect, serta Berita Acara UAT?",
    evidenceChecklist:
      "Laporan Uji Fungsional/Load/Security/UX, Log Defect Management, & Berita Acara UAT.",
    evidenceItems: [
      "Laporan hasil uji fungsional, uji beban (load testing), keamanan aplikasi (DAST), dan UX",
      "Rekaman pelacakan produk cacat (defect tracking) hingga status closed/waived",
      "Berita Acara User Acceptance Testing (UAT) yang ditandatangani pemilik bisnis/klien",
    ],
    sampleClaimScore: 80,
    sampleDesignScore: 70,
    sampleExecutionScore: 56,
  },

  // ================= ENT: ENTERPRISE ACCOUNT & CHANNEL =================
  {
    activityId: "APO05.02.A1",
    objectiveId: "APO05",
    domain: "APO",
    objectiveName: "Managed Portfolio — Enterprise Segment",
    practiceId: "APO05.02",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_ENT_SALES",
    targetOrgCodes: ["ENT"],
    respondentRoleLabel: "Enterprise Account & Channel Department (ENT)",
    respondentQuote:
      "Setiap peluang proyek korporat dihitung proyeksi marginnya, namun negosiasi jadwal go-live kadang berjalan sebelum estimasi teknis dikunci.",
    standardText:
      "Evaluate profit and loss (P&L), pricing proposals, and delivery readiness for every Enterprise business initiation.",
    translatedPrompt:
      "Ketika menyusun proposal harga dan kesepakatan proyek kustom Enterprise, apakah selalu didahului analisis untung-rugi (P&L) serta validasi kapasitas dari tim Solution Delivery?",
    evidenceChecklist:
      "Kajian P&L Proyek Enterprise, Lembar Sign-off Pre-Sales DLV, & Kontrak Layanan B2B.",
    evidenceItems: [
      "Kertas kerja analisis keuntungan & kerugian (P&L) untuk setiap inisiasi proyek Enterprise",
      "Bukti validasi kapasitas dan jadwal teknis sebelum komitmen kontrak disepakati",
      "Rekaman verifikasi kelengkapan dokumen kesepakatan layanan dan penagihan",
    ],
    sampleClaimScore: 80,
    sampleDesignScore: 40,
    sampleExecutionScore: 30,
  },
  {
    activityId: "APO09.03.A1",
    objectiveId: "APO09",
    domain: "APO",
    objectiveName: "Managed Service Agreements — Enterprise & Channel",
    practiceId: "APO09.03",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_ENT_SALES",
    targetOrgCodes: ["ENT"],
    respondentRoleLabel: "Enterprise Account & Channel Department (ENT)",
    respondentQuote:
      "Mitra reseller dan akun korporat utama dipantau penjualannya tiap bulan, tetapi evaluasi kepatuhan SLA saluran distribusi sedang kami rapikan.",
    standardText:
      "Manage strategic enterprise accounts and distribution channels (resellers, partners, agents) based on formal agreements and KPIs.",
    translatedPrompt:
      "Apakah pengelolaan akun korporat strategis dan jaringan saluran distribusi (reseller/agen) telah diikat perjanjian resmi beserta evaluasi kinerja berbasis KPI?",
    evidenceChecklist:
      "Perjanjian Kerja Sama Reseller/Channel, Rencana Akun Strategis, & Laporan Evaluasi KPI Channel.",
    evidenceItems: [
      "Perjanjian resmi dengan pelanggan Enterprise serta mitra saluran distribusi",
      "Dokumen rencana pengelolaan akun strategis (Account Plan) tahunan",
      "Laporan evaluasi pencapaian KPI akun utama dan mitra saluran distribusi",
    ],
    sampleClaimScore: 78,
    sampleDesignScore: 45,
    sampleExecutionScore: 35,
  },

  // ================= PUB: PUBLIC SECTOR ACCOUNT DEPARTMENT =================
  {
    activityId: "APO08.02.A1",
    objectiveId: "APO08",
    domain: "APO",
    objectiveName: "Managed Relationships — Public Sector",
    practiceId: "APO08.02",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_GOV_SALES",
    targetOrgCodes: ["PUB"],
    respondentRoleLabel: "Public Sector Account Department (PUB)",
    respondentQuote:
      "Koordinasi dengan klien sektor publik dilakukan intensif mengikuti dinamika anggaran dan pembaruan regulasi layanan publik.",
    standardText:
      "Align public sector solution proposals with agency budgets and regulatory requirements while managing stakeholder escalations.",
    translatedPrompt:
      "Apakah analisa kebutuhan proyek sektor publik selalu diselaraskan dengan pagu anggaran dan regulasi yang berlaku, serta setiap keluhan layanan ditangani sesuai target waktu?",
    evidenceChecklist:
      "Analisa Kebutuhan & Anggaran Proyek Publik, Log Penanganan Eskalasi Klien, & Risalah Koordinasi Regulasi.",
    evidenceItems: [
      "Dokumen analisa kebutuhan bisnis yang selaras dengan pagu anggaran instansi",
      "Log penerimaan dan penyelesaian pertanyaan/keluhan klien sektor publik",
      "Risalah komunikasi penyesuaian layanan terhadap perubahan regulasi",
    ],
    sampleClaimScore: 82,
    sampleDesignScore: 48,
    sampleExecutionScore: 38,
  },
  {
    activityId: "APO09.04.A1",
    objectiveId: "APO09",
    domain: "APO",
    objectiveName: "Managed Service Agreements — Public Sector Contracts",
    practiceId: "APO09.04",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_GOV_SALES",
    targetOrgCodes: ["PUB"],
    respondentRoleLabel: "Public Sector Account Department (PUB)",
    respondentQuote:
      "Setiap kontrak sektor publik ditinjau bersama tim legal, dan dokumentasi evaluasi margin per proyek sedang kami standarkan.",
    standardText:
      "Manage public sector contract negotiations aligned with legal/compliance rules, billing milestones, and segment P&L.",
    translatedPrompt:
      "Apakah seluruh perjanjian kontrak sektor publik telah melewati verifikasi kepatuhan hukum, dilengkapi analisis P&L proyek, dan memiliki bukti serah-terima penagihan yang tertib?",
    evidenceChecklist:
      "Kontrak Layanan Sektor Publik, Lembar Review Hukum, Analisis P&L Proyek, & Berita Acara Penagihan.",
    evidenceItems: [
      "Kontrak perjanjian layanan sektor publik yang telah disetujui fungsi legal",
      "Analisis keuntungan & kerugian (P&L) untuk setiap proyek segmen publik",
      "Berita acara penyelesaian pekerjaan sebagai dasar penagihan resmi",
    ],
    sampleClaimScore: 80,
    sampleDesignScore: 50,
    sampleExecutionScore: 40,
  },

  // ================= MKT: GROWTH MARKETING & PERFORMANCE INSIGHT =================
  {
    activityId: "MEA01.03.A1",
    objectiveId: "MEA01",
    domain: "MEA",
    objectiveName: "Managed Performance & Conformance Monitoring",
    practiceId: "MEA01.03",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_MKT_INSIGHT",
    targetOrgCodes: ["MKT"],
    respondentRoleLabel: "Growth Marketing & Performance Insight Department (MKT)",
    respondentQuote:
      "Laporan kinerja bisnis digital disusun rutin setiap bulan untuk pimpinan, namun rekonsiliasi data lintas sistem masih semi-manual.",
    standardText:
      "Compile actionable digital business performance reports and monitor marketing and commercial execution against targets.",
    translatedPrompt:
      "Apakah perencanaan kampanye pemasaran, pemantauan realisasi target komersial, dan laporan kinerja bisnis digital telah menyajikan insight akurat bagi manajemen?",
    evidenceChecklist:
      "Rencana Pemasaran Tahunan & Laporan Evaluasi Kinerja Bisnis Digital Bulanan/Kuartalan.",
    evidenceItems: [
      "Dokumen perencanaan strategi pemasaran digital dan target akuisisi",
      "Laporan kinerja bisnis digital berkala beserta analisis tren dan rekomendasi",
      "Rekaman evaluasi efektivitas kampanye dan konversi penjualan",
    ],
    sampleClaimScore: 79,
    sampleDesignScore: 58,
    sampleExecutionScore: 48,
  },
  {
    activityId: "APO08.05.A1",
    objectiveId: "APO08",
    domain: "APO",
    objectiveName: "Managed Relationships — Customer Insight & Surveys",
    practiceId: "APO08.05",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_MKT_INSIGHT",
    targetOrgCodes: ["MKT"],
    respondentRoleLabel: "Growth Marketing & Performance Insight Department (MKT)",
    respondentQuote:
      "Survei kepuasan pelanggan dilakukan berkala dan hasilnya dibagikan ke tim produk sebagai masukan roadmap fitur.",
    standardText:
      "Conduct customer satisfaction surveys and translate market insights into product improvement recommendations.",
    translatedPrompt:
      "Apakah pelaksanaan survei pelanggan dan riset pasar telah dianalisis secara sistematis menjadi rekomendasi pengembangan produk serta peluang pasar baru?",
    evidenceChecklist:
      "Laporan Hasil Survei Pelanggan (CSAT/NPS) & Dokumen Rekomendasi Insight Produk.",
    evidenceItems: [
      "Instrumen dan laporan hasil survei kepuasan pelanggan berkala",
      "Dokumen rekomendasi pengembangan fitur produk berbasis umpan balik pelanggan",
      "Evaluasi konsistensi komunikasi pemasaran bersama mitra ekosistem",
    ],
    sampleClaimScore: 81,
    sampleDesignScore: 62,
    sampleExecutionScore: 52,
  },

  // ================= PRT: STRATEGIC PARTNERSHIPS & ALLIANCES =================
  {
    activityId: "APO10.03.A1",
    objectiveId: "APO10",
    domain: "APO",
    objectiveName: "Managed Vendors & Strategic Alliances",
    practiceId: "APO10.03",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_ALLIANCE_PARTNER",
    targetOrgCodes: ["PRT"],
    respondentRoleLabel: "Strategic Partnerships & Alliances Department (PRT)",
    respondentQuote:
      "Setiap calon mitra strategis melewati uji kelayakan bisnis/teknis dan diikat dengan NDA, MoU, serta PKS bersama tim legal.",
    standardText:
      "Evaluate partner feasibility, execute formal partnership agreements (NDA/MoU/PKS) with legal, and monitor alliance performance.",
    translatedPrompt:
      "Apakah seluruh kerja sama aliansi strategis telah melalui uji kelayakan calon mitra, pengikatan NDA/MoU/PKS bersama fungsi legal, serta evaluasi kinerja berkala?",
    evidenceChecklist:
      "Kajian Uji Kelayakan Mitra, Dokumen NDA/MoU/PKS, & Laporan Evaluasi Kinerja Aliansi.",
    evidenceItems: [
      "Dokumen evaluasi kompetensi, kapasitas, keamanan, dan reputasi calon mitra",
      "Arsip NDA, MoU, dan Perjanjian Kerja Sama (PKS) yang telah ditinjau legal",
      "Laporan evaluasi berkala pencapaian target dan kepatuhan komitmen mitra",
    ],
    sampleClaimScore: 80,
    sampleDesignScore: 58,
    sampleExecutionScore: 44,
  },
  {
    activityId: "APO06.03.A1",
    objectiveId: "APO06",
    domain: "APO",
    objectiveName: "Managed Budget & Costs — Alliance Commercial Models",
    practiceId: "APO06.03",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_ALLIANCE_PARTNER",
    targetOrgCodes: ["PRT"],
    respondentRoleLabel: "Strategic Partnerships & Alliances Department (PRT)",
    respondentQuote:
      "Skema revenue sharing dan cost allocation selalu dihitung bersama tim finansial dan teknis sebelum negosiasi kemitraan dikunci.",
    standardText:
      "Structure partnership models and negotiate financial impacts (cost allocation, revenue sharing) based on formal assessments.",
    translatedPrompt:
      "Apakah penyusunan skema bagi hasil (revenue sharing) dan alokasi biaya (cost allocation) kemitraan selalu didasarkan pada kajian tertulis tim bisnis serta teknis?",
    evidenceChecklist:
      "Kertas Kerja Perhitungan Revenue Sharing / Cost Allocation & Berita Acara Kajian Kemitraan.",
    evidenceItems: [
      "Dokumen struktur model bisnis kemitraan beserta pembagian tanggung jawab",
      "Kertas kerja perhitungan cost allocation dan revenue sharing tervalidasi",
      "Risalah negosiasi komersial dan persetujuan skema kemitraan",
    ],
    sampleClaimScore: 77,
    sampleDesignScore: 52,
    sampleExecutionScore: 40,
  },

  // ================= SEC: CLOUD OPERATIONS & CYBER SECURITY =================
  {
    activityId: "DSS05.04.A1",
    objectiveId: "DSS05",
    domain: "DSS",
    objectiveName: "Managed Security Services, Access Rights & ISO 27001",
    practiceId: "DSS05.04",
    capabilityLevel: 2,
    targetLevel: 3,
    functionalScopeId: "FUNC_INFRA_SEC_SOC",
    targetOrgCodes: ["SEC"],
    respondentRoleLabel: "Cloud Operations & Cyber Security Department (SEC)",
    respondentQuote:
      "Pemantauan ancaman siber bersama SOC dan kontrol ISO 27001 berjalan aktif, namun User Access Review kuartalan masih terus dirapikan dokumentasinya.",
    standardText:
      "Manage logical access rights, vulnerability monitoring, SOC incident response, and ISO 27001 Information Security Management System.",
    translatedPrompt:
      "Apakah pengaturan hak akses istimewa, pemantauan kerentanan & insiden SOC, serta pemeliharaan kontrol SMKI ISO/IEC 27001 telah dilaksanakan dan ditinjau ulang secara berkala?",
    evidenceChecklist:
      "Berita Acara User Access Review (UAR), Laporan Kerentanan & Insiden SOC, & Dokumen Audit ISO 27001.",
    evidenceItems: [
      "Rekaman peninjauan ulang hak akses pengguna dan admin (User Access Review) kuartalan",
      "Laporan pemindaian kerentanan (VA/Pentest), respon insiden, & evaluasi SLA SOC",
      "Bukti pelaksanaan audit internal dan kepatuhan kontrol ISO/IEC 27001",
    ],
    sampleClaimScore: 88,
    sampleDesignScore: 82,
    sampleExecutionScore: 68,
  },
  {
    activityId: "DSS01.03.A1",
    objectiveId: "DSS01",
    domain: "DSS",
    objectiveName: "Managed Cloud Operations & SLA Achievement",
    practiceId: "DSS01.03",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_INFRA_SEC_SOC",
    targetOrgCodes: ["SEC"],
    respondentRoleLabel: "Cloud Operations & Cyber Security Department (SEC)",
    respondentQuote:
      "Ketersediaan klaster produksi, penggunaan kapasitas cloud, dan penyelesaian tiket insiden dipantau harian demi menjaga target SLA.",
    standardText:
      "Perform infrastructure/network/application maintenance, evaluate cloud partners, handle incident escalations, and achieve operational SLAs.",
    translatedPrompt:
      "Apakah pemeliharaan infrastruktur cloud/jaringan, evaluasi kinerja vendor infrastruktur, penanganan eskalasi gangguan pelanggan, serta pelaporan SLA berjalan konsisten?",
    evidenceChecklist:
      "Laporan Bulanan SLA & Kapasitas Cloud, Log Incident/Problem Management, & Evaluasi Vendor Infra.",
    evidenceItems: [
      "Laporan operasional bulanan mencakup utilisasi kapasitas dan pencapaian SLA",
      "Log tiket penanganan gangguan (Incident & Root Cause Analysis)",
      "Laporan evaluasi kinerja vendor/mitra infrastruktur cloud dan jaringan",
    ],
    sampleClaimScore: 85,
    sampleDesignScore: 76,
    sampleExecutionScore: 66,
  },

  // ================= DEV: DIGITAL PRODUCT ENGINEERING =================
  {
    activityId: "BAI03.05.A1",
    objectiveId: "BAI03",
    domain: "BAI",
    objectiveName: "Managed Solutions Build & Product Lifecycle",
    practiceId: "BAI03.05",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_PROD_PORTFOLIO",
    targetOrgCodes: ["DEV"],
    respondentRoleLabel: "Digital Product Engineering Department (DEV)",
    respondentQuote:
      "Siklus hidup produk SaaS dan API inti kami kelola mulai dari desain hingga evaluasi metrik adopsi dan ROI produk.",
    standardText:
      "Oversee end-to-end product lifecycle from planning, secure build, launch, maintenance to retirement, and track product ROI.",
    translatedPrompt:
      "Apakah pengelolaan siklus hidup portofolio produk digital (mulai perencanaan, pengembangan aman, peluncuran, pemeliharaan hingga pensiun produk) dilengkapi evaluasi adopsi dan ROI?",
    evidenceChecklist:
      "Dokumentasi Siklus Hidup Produk (SDLC), Prosedur Decommissioning Produk, & Laporan KPI/ROI Produk.",
    evidenceItems: [
      "Dokumentasi tahapan siklus hidup produk mulai dari PRD hingga panduan pemeliharaan/decommissioning",
      "Laporan kinerja produk mencakup tingkat adopsi pengguna, reliabilitas, dan ROI",
      "Bukti pelaksanaan code review dan pengujian keamanan kode statis (SAST)",
    ],
    sampleClaimScore: 84,
    sampleDesignScore: 58,
    sampleExecutionScore: 48,
  },
  {
    activityId: "BAI01.04.A1",
    objectiveId: "BAI01",
    domain: "BAI",
    objectiveName: "Managed Programs & Cross-Functional Task Forces",
    practiceId: "BAI01.04",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_PROD_PORTFOLIO",
    targetOrgCodes: ["DEV"],
    respondentRoleLabel: "Digital Product Engineering Department (DEV)",
    respondentQuote:
      "Untuk inisiatif peluncuran produk besar lintas divisi, kami membentuk tim task force khusus, walau surat penugasannya kadang menyusul.",
    standardText:
      "Coordinate cross-functional product launch programs and formalize task force roles and charters.",
    translatedPrompt:
      "Apakah dalam setiap program peluncuran produk strategis lintas fungsi, susunan peran dan mandat tim satuan tugas (task force) selalu disahkan secara formal sejak awal?",
    evidenceChecklist:
      "Piagam Penugasan Tim Task Force, Jadwal Rilis Lintas Fungsi, & Evaluasi Pasca-Peluncuran.",
    evidenceItems: [
      "Dokumen penugasan resmi tim lintas fungsi beserta pembagian peran dan tanggung jawab",
      "Rencana kerja terpadu peluncuran produk antara tim rekayasa, operasi, dan komersial",
      "Laporan evaluasi ketepatan jadwal peluncuran produk (Post-Launch Review)",
    ],
    sampleClaimScore: 78,
    sampleDesignScore: 50,
    sampleExecutionScore: 42,
  },

  // ================= DLV: SOLUTION ARCHITECTURE & DELIVERY =================
  {
    activityId: "BAI02.03.A1",
    objectiveId: "BAI02",
    domain: "BAI",
    objectiveName: "Managed Requirements, Pre-Sales Estimation & Solution Design",
    practiceId: "BAI02.03",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_SOL_DELIVERY",
    targetOrgCodes: ["DLV"],
    respondentRoleLabel: "Solution Architecture & Delivery Department (DLV)",
    respondentQuote:
      "Kami menyusun estimasi mandays/biaya dan dokumen desain solusi teknis untuk setiap peluang integrasi klien.",
    standardText:
      "Provide technical pre-sales support, standardized resource estimation (time and cost), and architecture-aligned solution designs.",
    translatedPrompt:
      "Apakah dukungan teknis pre-sales selalu menghasilkan lembar estimasi sumber daya (waktu & biaya) yang terstandar serta desain solusi yang selaras dengan Blueprint ARC?",
    evidenceChecklist:
      "Lembar Estimasi Pre-Sales (Mandays & Biaya), Dokumen Solution Design, & Bukti Penyelarasan Arsitektur.",
    evidenceItems: [
      "Template dan rekaman kalkulasi estimasi waktu serta biaya pada tahap pre-sales",
      "Dokumen High-Level / Low-Level Solution Design sesuai kebutuhan klien",
      "Bukti verifikasi kesesuaian desain solusi proyek terhadap standar Enterprise Architecture (ARC)",
    ],
    sampleClaimScore: 81,
    sampleDesignScore: 54,
    sampleExecutionScore: 45,
  },
  {
    activityId: "BAI11.05.A1",
    objectiveId: "BAI11",
    domain: "BAI",
    objectiveName: "Managed Projects — Solution Delivery & Operational Handover",
    practiceId: "BAI11.05",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_SOL_DELIVERY",
    targetOrgCodes: ["DLV"],
    respondentRoleLabel: "Solution Architecture & Delivery Department (DLV)",
    respondentQuote:
      "Implementasi solusi dan pendampingan pasca go-live berjalan baik, namun kelengkapan runbook serah terima ke operasi masih kami tingkatkan.",
    standardText:
      "Execute project delivery, provide implementation and post-implementation support, and complete formal operational handover.",
    translatedPrompt:
      "Apakah eksekusi delivery proyek, dukungan pasca-implementasi, serta serah terima dokumen operasi (operational runbook) ke tim SEC telah dievaluasi berdasarkan KPI?",
    evidenceChecklist:
      "Berita Acara Implementasi (BAST), Runbook Serah Terima Operasi, & Laporan KPI Delivery Proyek.",
    evidenceItems: [
      "Berita acara penyelesaian implementasi solusi dan serah terima ke tim operasi (SEC)",
      "Rekaman dukungan teknis masa pemeliharaan pasca go-live (hypercare)",
      "Laporan evaluasi ketepatan waktu, mutu, dan anggaran delivery proyek",
    ],
    sampleClaimScore: 83,
    sampleDesignScore: 56,
    sampleExecutionScore: 48,
  },

  // ================= TRB: AGILE PRODUCT TRIBES =================
  {
    activityId: "BAI06.01.A1",
    objectiveId: "BAI06",
    domain: "BAI",
    objectiveName: "Managed IT Changes & Inter-Tribe Dependencies",
    practiceId: "BAI06.01",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_AGILE_TRIBES",
    targetOrgCodes: ["TRB"],
    respondentRoleLabel: "Agile Product Tribes (TRB)",
    respondentQuote:
      "Rilis sprint reguler tercatat di tiket, tetapi saat ada perbaikan darurat terkadang squad langsung melakukan hotfix agar cepat pulih.",
    standardText:
      "Manage inter-Tribe dependencies, cross-Tribe collaboration, and controlled production change authorization across agile squads.",
    translatedPrompt:
      "Apakah pengelolaan ketergantungan antar-Tribe serta setiap deployment fitur maupun hotfix darurat ke produksi selalu dilengkapi tiket Change Request, analisis dampak, dan otorisasi sah?",
    evidenceChecklist:
      "Peta Dependensi Lintas Tribe, Sampel 10 Tiket Change Request Produksi, & Dokumen Rollback Plan.",
    evidenceItems: [
      "Dokumentasi pemetaan ketergantungan teknis antar-Tribe pada setiap siklus perencanaan",
      "Sampel 10 deployment produksi terakhir (termasuk emergency hotfix) lengkap dengan tiket persetujuan",
      "Dokumen rencana pemulihan (Rollback Plan) untuk setiap perubahan produksi berisiko",
    ],
    sampleClaimScore: 85,
    sampleDesignScore: 50,
    sampleExecutionScore: 44,
  },
  {
    activityId: "APO02.05.A1",
    objectiveId: "APO02",
    domain: "APO",
    objectiveName: "Managed Strategy — Tribe OKR Alignment & Adaptation",
    practiceId: "APO02.05",
    capabilityLevel: 2,
    targetLevel: 2,
    functionalScopeId: "FUNC_AGILE_TRIBES",
    targetOrgCodes: ["TRB"],
    respondentRoleLabel: "Agile Product Tribes (TRB)",
    respondentQuote:
      "OKR setiap Tribe diselaraskan tiap kuartal dengan sasaran bisnis Direktorat, meski dokumentasi retrospektif lintas Tribe masih ringkas.",
    standardText:
      "Ensure all Tribes align with digital business goals and periodically test and adapt Tribe strategies.",
    translatedPrompt:
      "Apakah seluruh Tribe memiliki sasaran kuartalan (OKR) yang tervalidasi selaras dengan tujuan Direktorat serta melakukan evaluasi adaptasi strategi secara berkala?",
    evidenceChecklist:
      "Matriks Penyelarasan OKR Tribe & Risalah Evaluasi Kuartalan Strategi Tribe (Quarterly Business Review).",
    evidenceItems: [
      "Matriks penyelarasan OKR seluruh Tribe terhadap target strategis Direktorat",
      "Rekaman evaluasi capaian kuartalan (Quarterly Business Review) masing-masing Tribe",
      "Dokumen penyesuaian prioritas backlog berdasarkan hasil evaluasi pasar/kinerja",
    ],
    sampleClaimScore: 80,
    sampleDesignScore: 52,
    sampleExecutionScore: 45,
  },
];

export const INITIAL_CAPA_SEED: CapaItem[] = [
  {
    id: "CAPA-2026-01",
    objectiveId: "APO05",
    activityId: "APO05.02.A1",
    functionalScopeId: "FUNC_ENT_SALES",
    unitName: "Enterprise Account & Channel Department",
    unitCode: "ENT",
    severity: "CRITICAL",
    finding:
      "Sejumlah proposal kustomisasi proyek B2B disepakati jadwalnya sebelum lembar estimasi kapasitas dari DLV dan review arsitektur ARC diselesaikan.",
    recommendation:
      "Terapkan gerbang persetujuan pra-kontrak yang mewajibkan lampiran estimasi sumber daya DLV serta analisis P&L.",
    picEmail: "ent@nusantaradigital.example",
    dueDate: "2026-12-30",
    status: "IN_PROGRESS",
  },
  {
    id: "CAPA-2026-02",
    objectiveId: "APO14",
    activityId: "APO14.02.A1",
    functionalScopeId: "FUNC_DATA_GOV",
    unitName: "IT Governance, Risk & Policy Department",
    unitCode: "GRC",
    severity: "HIGH",
    finding:
      "Matriks klasifikasi data dan jadwal retensi otomatis siklus hidup data belum diterapkan seragam di seluruh lini produk.",
    recommendation:
      "Sahkan Standar Siklus Hidup & Klasifikasi Data selaras UU PDP serta tetapkan Data Steward pada setiap produk.",
    picEmail: "grc@nusantaradigital.example",
    dueDate: "2027-01-20",
    status: "IN_PROGRESS",
  },
  {
    id: "CAPA-2026-03",
    objectiveId: "BAI06",
    activityId: "BAI06.01.A1",
    functionalScopeId: "FUNC_AGILE_TRIBES",
    unitName: "Agile Product Tribes",
    unitCode: "TRB",
    severity: "CRITICAL",
    finding:
      "Beberapa deployment perbaikan darurat (emergency hotfix) ke lingkungan produksi belum melampirkan Rollback Plan dan tiket persetujuan formal.",
    recommendation:
      "Aktifkan kebijakan wajib ID tiket Change Approval pada pipeline CI/CD produksi untuk seluruh Tribe.",
    picEmail: "trb@nusantaradigital.example",
    dueDate: "2027-01-15",
    status: "OPEN",
  },
  {
    id: "CAPA-2026-04",
    objectiveId: "DSS05",
    activityId: "DSS05.04.A1",
    functionalScopeId: "FUNC_INFRA_SEC_SOC",
    unitName: "Cloud Operations & Cyber Security Department",
    unitCode: "SEC",
    severity: "HIGH",
    finding:
      "Dokumentasi peninjauan ulang hak akses istimewa (User Access Review) kuartalan belum seragam di seluruh akun infrastruktur pendukung.",
    recommendation:
      "Laksanakan User Access Review terjadwal setiap kuartal dan unggah berita acaranya ke S3 Evidence Vault untuk diverifikasi GRC.",
    picEmail: "sec@nusantaradigital.example",
    dueDate: "2027-01-31",
    status: "EVIDENCE_UPLOADED",
  },
  {
    id: "CAPA-2026-05",
    objectiveId: "BAI07",
    activityId: "BAI07.05.A1",
    functionalScopeId: "FUNC_QA_COE",
    unitName: "Quality Assurance & Test Engineering Department",
    unitCode: "QAE",
    severity: "MEDIUM",
    finding:
      "Percepatan peluncuran modul integrasi mitra dilakukan dengan penundaan skenario uji beban puncak sekunder.",
    recommendation:
      "Jalankan uji beban penuh pada jendela pemeliharaan terdekat; risiko rilis dikendalikan melalui Digital Risk Waiver 30 hari.",
    picEmail: "qae@nusantaradigital.example",
    dueDate: "2026-12-28",
    status: "RISK_WAIVED",
    waiverReason:
      "Target go-live integrasi mitra akhir tahun; mitigasi auto-scaling, rate-limiting, & pemantauan SOC 24/7 aktif.",
    waiverApprovedBy: "Managing Director of Digital Business",
    caDigitalSigned: true,
  },
];
