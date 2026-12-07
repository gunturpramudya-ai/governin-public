export type AppAccessRole =
  | "GOV_POLICY_ADMIN"   // GRC - IT Governance, Risk & Policy Dept (Lead Operator & Governance Authority)
  | "ARCH_GATEKEEPER"    // ARC - Enterprise Planning & Architecture Dept
  | "EXECUTIVE_DIRECTOR" // DIR - Digital Business Directorate (EDM Governing Body)
  | "DIVISION_HEAD"      // STR, COM, OPD - Division Heads
  | "SME_ADVISOR"        // SME - Subject Matter Experts Panel (Consulted Advisor)
  | "DEPT_RESPONDENT";   // ENT, PUB, MKT, PRT, SEC, DEV, DLV, TRB, PKI, QAE (1st Line Respondents)

export interface DepartmentAccount {
  email: string;
  passwordPlain: string;
  fullName: string;
  jobTitle: string;
  unitCode: string;
  unitName: string;
  divisionGroup:
    | "Directorate & Advisory"
    | "Strategy, Architecture & Governance Division (STR)"
    | "Digital Commercial Division (COM)"
    | "Digital Product & Cloud Operations Division (OPD)";
  role: AppAccessRole;
  threeLinesLabel: string;
}

export type AuthSessionUser = Omit<DepartmentAccount, "passwordPlain">;

export const SESSION_COOKIE_NAME = "governin_public_session_v36";
export const DEFAULT_SHARED_PASSWORD = "DemoGov#2026";

/**
 * 17 Sandbox Demo Accounts for PT Nusantara Digital Tbk (SK-DIR/010/IX/2026)
 * Codes: STR, SME, ARC, COM, OPD, QAE, GRC, PKI, TRB, SEC, DEV, DLV, PRT, PUB, ENT, MKT, DIR
 */
export const DEPARTMENT_ACCOUNTS: DepartmentAccount[] = [
  // === STRATEGY, ARCHITECTURE & GOVERNANCE DIVISION (STR) ===
  {
    email: "grc@nusantaradigital.example",
    passwordPlain: DEFAULT_SHARED_PASSWORD,
    fullName: "Lead Assessor — IT Governance, Risk & Policy (GRC)",
    jobTitle: "IT Governance, Risk & Policy Department (Governance Authority)",
    unitCode: "GRC",
    unitName: "IT Governance, Risk & Policy Department",
    divisionGroup: "Strategy, Architecture & Governance Division (STR)",
    role: "GOV_POLICY_ADMIN",
    threeLinesLabel: "2nd Line • Governance Authority",
  },
  {
    email: "arc@nusantaradigital.example",
    passwordPlain: DEFAULT_SHARED_PASSWORD,
    fullName: "Head of Enterprise Planning & Architecture (ARC)",
    jobTitle: "Enterprise Planning & Architecture Department",
    unitCode: "ARC",
    unitName: "Enterprise Planning & Architecture Department",
    divisionGroup: "Strategy, Architecture & Governance Division (STR)",
    role: "ARCH_GATEKEEPER",
    threeLinesLabel: "2nd Line • Blueprint & Architecture",
  },
  {
    email: "pki@nusantaradigital.example",
    passwordPlain: DEFAULT_SHARED_PASSWORD,
    fullName: "Head of Digital Trust & Certificate Services (PKI)",
    jobTitle: "Digital Trust & Certificate Services Department (CA/PKI)",
    unitCode: "PKI",
    unitName: "Digital Trust & Certificate Services Department",
    divisionGroup: "Strategy, Architecture & Governance Division (STR)",
    role: "DEPT_RESPONDENT",
    threeLinesLabel: "1st Line • Digital Trust & PKI",
  },
  {
    email: "qae@nusantaradigital.example",
    passwordPlain: DEFAULT_SHARED_PASSWORD,
    fullName: "Head of Quality Assurance & Test Engineering (QAE)",
    jobTitle: "Quality Assurance & Test Engineering Department",
    unitCode: "QAE",
    unitName: "Quality Assurance & Test Engineering Department",
    divisionGroup: "Strategy, Architecture & Governance Division (STR)",
    role: "DEPT_RESPONDENT",
    threeLinesLabel: "1st Line • Solution Testing & UAT",
  },
  {
    email: "str.head@nusantaradigital.example",
    passwordPlain: DEFAULT_SHARED_PASSWORD,
    fullName: "VP Strategy, Architecture & Governance (STR)",
    jobTitle: "Division Head — Strategy, Architecture & Governance Division",
    unitCode: "STR",
    unitName: "Strategy, Architecture & Governance Division",
    divisionGroup: "Strategy, Architecture & Governance Division (STR)",
    role: "DIVISION_HEAD",
    threeLinesLabel: "Division Head • STR",
  },

  // === DIGITAL COMMERCIAL DIVISION (COM) ===
  {
    email: "ent@nusantaradigital.example",
    passwordPlain: DEFAULT_SHARED_PASSWORD,
    fullName: "Head of Enterprise Account & Channel (ENT)",
    jobTitle: "Enterprise Account & Channel Department",
    unitCode: "ENT",
    unitName: "Enterprise Account & Channel Department",
    divisionGroup: "Digital Commercial Division (COM)",
    role: "DEPT_RESPONDENT",
    threeLinesLabel: "1st Line • Department Respondent",
  },
  {
    email: "pub@nusantaradigital.example",
    passwordPlain: DEFAULT_SHARED_PASSWORD,
    fullName: "Head of Public Sector Account (PUB)",
    jobTitle: "Public Sector Account Department",
    unitCode: "PUB",
    unitName: "Public Sector Account Department",
    divisionGroup: "Digital Commercial Division (COM)",
    role: "DEPT_RESPONDENT",
    threeLinesLabel: "1st Line • Department Respondent",
  },
  {
    email: "mkt@nusantaradigital.example",
    passwordPlain: DEFAULT_SHARED_PASSWORD,
    fullName: "Head of Growth Marketing & Insight (MKT)",
    jobTitle: "Growth Marketing & Performance Insight Department",
    unitCode: "MKT",
    unitName: "Growth Marketing & Performance Insight Department",
    divisionGroup: "Digital Commercial Division (COM)",
    role: "DEPT_RESPONDENT",
    threeLinesLabel: "1st Line • Department Respondent",
  },
  {
    email: "prt@nusantaradigital.example",
    passwordPlain: DEFAULT_SHARED_PASSWORD,
    fullName: "Head of Strategic Partnerships & Alliances (PRT)",
    jobTitle: "Strategic Partnerships & Alliances Department",
    unitCode: "PRT",
    unitName: "Strategic Partnerships & Alliances Department",
    divisionGroup: "Digital Commercial Division (COM)",
    role: "DEPT_RESPONDENT",
    threeLinesLabel: "1st Line • Department Respondent",
  },
  {
    email: "com.head@nusantaradigital.example",
    passwordPlain: DEFAULT_SHARED_PASSWORD,
    fullName: "VP Digital Commercial (COM)",
    jobTitle: "Division Head — Digital Commercial Division",
    unitCode: "COM",
    unitName: "Digital Commercial Division",
    divisionGroup: "Digital Commercial Division (COM)",
    role: "DIVISION_HEAD",
    threeLinesLabel: "Division Head • COM",
  },

  // === DIGITAL PRODUCT & CLOUD OPERATIONS DIVISION (OPD) ===
  {
    email: "sec@nusantaradigital.example",
    passwordPlain: DEFAULT_SHARED_PASSWORD,
    fullName: "Head of Cloud Operations & Cyber Security (SEC)",
    jobTitle: "Cloud Operations & Cyber Security Department (SOC & ISO 27001)",
    unitCode: "SEC",
    unitName: "Cloud Operations & Cyber Security Department",
    divisionGroup: "Digital Product & Cloud Operations Division (OPD)",
    role: "DEPT_RESPONDENT",
    threeLinesLabel: "1st Line • Department Respondent",
  },
  {
    email: "dev@nusantaradigital.example",
    passwordPlain: DEFAULT_SHARED_PASSWORD,
    fullName: "Head of Digital Product Engineering (DEV)",
    jobTitle: "Digital Product Engineering Department",
    unitCode: "DEV",
    unitName: "Digital Product Engineering Department",
    divisionGroup: "Digital Product & Cloud Operations Division (OPD)",
    role: "DEPT_RESPONDENT",
    threeLinesLabel: "1st Line • Department Respondent",
  },
  {
    email: "dlv@nusantaradigital.example",
    passwordPlain: DEFAULT_SHARED_PASSWORD,
    fullName: "Head of Solution Architecture & Delivery (DLV)",
    jobTitle: "Solution Architecture & Delivery Department",
    unitCode: "DLV",
    unitName: "Solution Architecture & Delivery Department",
    divisionGroup: "Digital Product & Cloud Operations Division (OPD)",
    role: "DEPT_RESPONDENT",
    threeLinesLabel: "1st Line • Department Respondent",
  },
  {
    email: "trb@nusantaradigital.example",
    passwordPlain: DEFAULT_SHARED_PASSWORD,
    fullName: "Lead of Agile Product Tribes (TRB)",
    jobTitle: "Agile Product Tribes",
    unitCode: "TRB",
    unitName: "Agile Product Tribes",
    divisionGroup: "Digital Product & Cloud Operations Division (OPD)",
    role: "DEPT_RESPONDENT",
    threeLinesLabel: "1st Line • Cross-Functional Tribes",
  },
  {
    email: "opd.head@nusantaradigital.example",
    passwordPlain: DEFAULT_SHARED_PASSWORD,
    fullName: "VP Digital Product & Cloud Operations (OPD)",
    jobTitle: "Division Head — Digital Product & Cloud Operations Division",
    unitCode: "OPD",
    unitName: "Digital Product & Cloud Operations Division",
    divisionGroup: "Digital Product & Cloud Operations Division (OPD)",
    role: "DIVISION_HEAD",
    threeLinesLabel: "Division Head • OPD",
  },

  // === DIRECTORATE & SUBJECT MATTER EXPERTS ===
  {
    email: "sme@nusantaradigital.example",
    passwordPlain: DEFAULT_SHARED_PASSWORD,
    fullName: "Principal Advisor — Subject Matter Experts (SME)",
    jobTitle: "Subject Matter Experts Panel",
    unitCode: "SME",
    unitName: "Subject Matter Experts Panel",
    divisionGroup: "Directorate & Advisory",
    role: "SME_ADVISOR",
    threeLinesLabel: "Advisory • Consulted (RACI)",
  },
  {
    email: "director@nusantaradigital.example",
    passwordPlain: DEFAULT_SHARED_PASSWORD,
    fullName: "Managing Director of Digital Business (DIR)",
    jobTitle: "Digital Business Directorate (EDM Governing Body)",
    unitCode: "DIR",
    unitName: "Digital Business Directorate",
    divisionGroup: "Directorate & Advisory",
    role: "EXECUTIVE_DIRECTOR",
    threeLinesLabel: "Governing Body • EDM",
  },
];

function getSecret(): string {
  const envSecret = process.env.AUTH_SESSION_SECRET || process.env.NEXTAUTH_SECRET;
  if (envSecret && envSecret !== "replace-with-32-byte-hex-secret-in-production") {
    return envSecret;
  }
  return "governin-open-source-sandbox-dev-hmac-secret-2026";
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function encodeTextBase64Url(text: string): string {
  return toBase64Url(new TextEncoder().encode(text));
}

function decodeTextBase64Url(b64url: string): string {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
  const binary = atob(b64 + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

async function signHmacSha256(message: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await globalThis.crypto.subtle.sign("HMAC", key, enc.encode(message));
  return toBase64Url(new Uint8Array(sig));
}

export function authenticateDepartmentAccount(
  identifier: string,
  password: string
): AuthSessionUser | null {
  const trimmed = identifier.trim();
  const lower = trimmed.toLowerCase();
  const upper = trimmed.toUpperCase();

  const found = DEPARTMENT_ACCOUNTS.find(
    (acc) =>
      (acc.email.toLowerCase() === lower || acc.unitCode === upper) &&
      acc.passwordPlain === password
  );
  if (!found) return null;
  const { passwordPlain, ...safeUser } = found;
  void passwordPlain;
  return safeUser;
}

export async function createSessionToken(
  user: AuthSessionUser,
  ttlSeconds = 60 * 60 * 12
): Promise<string> {
  const payload = {
    user,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encodedPayload = encodeTextBase64Url(JSON.stringify(payload));
  const signature = await signHmacSha256(encodedPayload, getSecret());
  return `${encodedPayload}.${signature}`;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<AuthSessionUser | null> {
  if (!token || !token.includes(".")) return null;
  const [encodedPayload, signature] = token.split(".");
  if (!encodedPayload || !signature) return null;

  try {
    const expectedSig = await signHmacSha256(encodedPayload, getSecret());
    if (expectedSig !== signature) return null;

    const decoded = JSON.parse(decodeTextBase64Url(encodedPayload)) as {
      user?: AuthSessionUser;
      exp?: number;
    };
    if (!decoded.user || !decoded.exp) return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded.user;
  } catch {
    return null;
  }
}

export function isGovernanceOperator(role?: AppAccessRole): boolean {
  return role === "GOV_POLICY_ADMIN";
}

export function canApproveRiskWaiver(role?: AppAccessRole): boolean {
  return (
    role === "EXECUTIVE_DIRECTOR" ||
    role === "DIVISION_HEAD" ||
    role === "GOV_POLICY_ADMIN"
  );
}
