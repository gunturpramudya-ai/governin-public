import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import type {
  ProfileAccessRole,
  ProfileAccountSpec,
} from "@/config/org-profile.types";

export type AppAccessRole = ProfileAccessRole;
export type DepartmentAccount = ProfileAccountSpec;
export type AuthSessionUser = Omit<DepartmentAccount, "passwordPlain">;

export const SESSION_COOKIE_NAME = `governin_session_${ACTIVE_ORG_PROFILE.profileId.toLowerCase()}`;
export const DEFAULT_SHARED_PASSWORD = ACTIVE_ORG_PROFILE.defaultSharedPassword;
export const DEPARTMENT_ACCOUNTS: DepartmentAccount[] =
  ACTIVE_ORG_PROFILE.accounts;

function getSecret(): string {
  const envSecret =
    process.env.AUTH_SESSION_SECRET || process.env.NEXTAUTH_SECRET;
  if (
    envSecret &&
    envSecret !== "replace-with-32-byte-hex-secret-in-production"
  ) {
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
  const sig = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    enc.encode(message)
  );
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
