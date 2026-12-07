import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

export const MAX_EVIDENCE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export const ALLOWED_EVIDENCE_MIMES: Record<string, string> = {
  "application/pdf": "PDF Document",
  "image/png": "PNG Image",
  "image/jpeg": "JPEG Image",
  "image/jpg": "JPEG Image",
  "image/webp": "WEBP Image",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "Word DOCX",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
    "Excel XLSX",
};

const EMPTY_BODY_SHA256 =
  "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

export interface S3VaultConfig {
  endpoint: string;
  region: string;
  accessKey: string;
  secretKey: string;
  bucket: string;
}

export function getS3VaultConfig(): S3VaultConfig {
  return {
    endpoint: process.env.S3_ENDPOINT || "http://localhost:9000",
    region: process.env.S3_REGION || "us-east-1",
    accessKey: process.env.S3_ACCESS_KEY || "demo_s3_access",
    secretKey: process.env.S3_SECRET_KEY || "demo_s3_secret_2026",
    bucket: process.env.S3_BUCKET_EVIDENCE || "cobit-evidence-vault",
  };
}

export function computeSha256Hex(buffer: Buffer | Uint8Array): string {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

export function sanitizeEvidenceFileName(rawName: string): string {
  const base = path.basename(rawName || "evidence.bin");
  const cleaned = base
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 120);
  return cleaned || "evidence.bin";
}

export function validateEvidenceFileMeta(params: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}): { valid: boolean; reason?: string } {
  if (!params.sizeBytes || params.sizeBytes <= 0) {
    return { valid: false, reason: "Berkas bukti kosong (0 byte)." };
  }
  if (params.sizeBytes > MAX_EVIDENCE_SIZE_BYTES) {
    return {
      valid: false,
      reason: "Ukuran berkas melebihi batas maksimum 15 MB.",
    };
  }
  if (!ALLOWED_EVIDENCE_MIMES[params.mimeType]) {
    return {
      valid: false,
      reason:
        "Format berkas tidak diizinkan. Gunakan PDF, PNG, JPG/JPEG, WEBP, DOCX, atau XLSX.",
    };
  }
  return { valid: true };
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data, "utf8").digest();
}

function sha256String(data: string): string {
  return crypto.createHash("sha256").update(data, "utf8").digest("hex");
}

function encodeS3Path(bucket: string, objectKey?: string): string {
  const encodedBucket = encodeURIComponent(bucket);
  if (!objectKey) return `/${encodedBucket}`;
  const encodedKey = objectKey
    .split("/")
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join("/");
  return `/${encodedBucket}/${encodedKey}`;
}

/**
 * Menghasilkan header tanda tangan standar AWS Signature Version 4 (AWS4-HMAC-SHA256)
 * untuk komunikasi langsung ke MinIO S3 tanpa ketergantungan library binary eksternal.
 */
export function buildAwsSigV4Headers(params: {
  method: "GET" | "PUT" | "HEAD";
  endpoint: string;
  region: string;
  accessKey: string;
  secretKey: string;
  bucket: string;
  objectKey?: string;
  payloadSha256?: string;
  now?: Date;
}): { url: string; headers: Record<string, string> } {
  const parsedEndpoint = new URL(params.endpoint);
  const host = parsedEndpoint.host; // mencakup port mis. minio:9000 atau localhost:9000
  const canonicalUri = encodeS3Path(params.bucket, params.objectKey);
  const payloadHash = params.payloadSha256 || EMPTY_BODY_SHA256;

  const dateObj = params.now ?? new Date();
  const isoBasic = dateObj.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const amzDate = isoBasic; // YYYYMMDDTHHMMSSZ
  const dateStamp = isoBasic.slice(0, 8); // YYYYMMDD

  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
  const canonicalHeaders =
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;

  const canonicalRequest = [
    params.method,
    canonicalUri,
    "", // canonicalQueryString
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${params.region}/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256String(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${params.secretKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, params.region);
  const kService = hmacSha256(kRegion, "s3");
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = crypto
    .createHmac("sha256", kSigning)
    .update(stringToSign, "utf8")
    .digest("hex");

  const authorization = `AWS4-HMAC-SHA256 Credential=${params.accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const baseOrigin = `${parsedEndpoint.protocol}//${parsedEndpoint.host}`;
  return {
    url: `${baseOrigin}${canonicalUri}`,
    headers: {
      Authorization: authorization,
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
    },
  };
}

let bucketChecked = false;

async function ensureMinioBucketExists(cfg: S3VaultConfig): Promise<void> {
  if (bucketChecked) return;

  const headReq = buildAwsSigV4Headers({
    method: "HEAD",
    endpoint: cfg.endpoint,
    region: cfg.region,
    accessKey: cfg.accessKey,
    secretKey: cfg.secretKey,
    bucket: cfg.bucket,
  });

  const headRes = await fetch(headReq.url, {
    method: "HEAD",
    headers: headReq.headers,
  });

  if (headRes.status === 404) {
    const putReq = buildAwsSigV4Headers({
      method: "PUT",
      endpoint: cfg.endpoint,
      region: cfg.region,
      accessKey: cfg.accessKey,
      secretKey: cfg.secretKey,
      bucket: cfg.bucket,
    });
    const putRes = await fetch(putReq.url, {
      method: "PUT",
      headers: putReq.headers,
    });
    if (!putRes.ok && putRes.status !== 409) {
      throw new Error(`Failed to create MinIO bucket: HTTP ${putRes.status}`);
    }
  } else if (!headRes.ok && headRes.status !== 200) {
    throw new Error(`MinIO HEAD bucket returned HTTP ${headRes.status}`);
  }

  bucketChecked = true;
}

function getLocalFallbackPath(objectKey: string): string {
  const rootDir = process.env.LOCAL_UPLOAD_DIR || path.join(process.cwd(), "uploads");
  return path.join(rootDir, ...objectKey.split("/").filter(Boolean));
}

export async function uploadEvidenceToVault(params: {
  objectKey: string;
  buffer: Buffer;
  mimeType: string;
  sha256Hex: string;
}): Promise<{
  storageDriver: "MINIO_S3" | "LOCAL_FALLBACK";
  bucketName: string;
  objectKey: string;
}> {
  const cfg = getS3VaultConfig();

  try {
    await ensureMinioBucketExists(cfg);

    const signedPut = buildAwsSigV4Headers({
      method: "PUT",
      endpoint: cfg.endpoint,
      region: cfg.region,
      accessKey: cfg.accessKey,
      secretKey: cfg.secretKey,
      bucket: cfg.bucket,
      objectKey: params.objectKey,
      payloadSha256: params.sha256Hex,
    });

    const putRes = await fetch(signedPut.url, {
      method: "PUT",
      headers: {
        ...signedPut.headers,
        "Content-Type": params.mimeType,
        "Content-Length": String(params.buffer.byteLength),
      },
      body: new Uint8Array(params.buffer),
    });

    if (!putRes.ok) {
      const errText = await putRes.text();
      throw new Error(`MinIO PUT failed (${putRes.status}): ${errText}`);
    }

    return {
      storageDriver: "MINIO_S3",
      bucketName: cfg.bucket,
      objectKey: params.objectKey,
    };
  } catch (err) {
    console.warn(
      "MinIO S3 unreachable, storing evidence in tamper-checked LOCAL_FALLBACK:",
      err
    );
    const localFile = getLocalFallbackPath(params.objectKey);
    await fs.mkdir(path.dirname(localFile), { recursive: true });
    await fs.writeFile(localFile, params.buffer);

    return {
      storageDriver: "LOCAL_FALLBACK",
      bucketName: cfg.bucket,
      objectKey: params.objectKey,
    };
  }
}

export async function readEvidenceFromVault(params: {
  storageDriver: string;
  bucketName: string;
  objectKey: string;
}): Promise<Buffer> {
  const cfg = getS3VaultConfig();

  if (params.storageDriver === "MINIO_S3") {
    const signedGet = buildAwsSigV4Headers({
      method: "GET",
      endpoint: cfg.endpoint,
      region: cfg.region,
      accessKey: cfg.accessKey,
      secretKey: cfg.secretKey,
      bucket: params.bucketName || cfg.bucket,
      objectKey: params.objectKey,
    });

    const res = await fetch(signedGet.url, {
      method: "GET",
      headers: signedGet.headers,
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`MinIO GET failed with HTTP ${res.status}`);
    }

    const arrayBuf = await res.arrayBuffer();
    return Buffer.from(arrayBuf);
  }

  const localFile = getLocalFallbackPath(params.objectKey);
  return fs.readFile(localFile);
}

export async function verifyEvidenceObjectIntegrity(params: {
  storageDriver: string;
  bucketName: string;
  objectKey: string;
  expectedSha256: string;
}): Promise<{
  intact: boolean;
  recomputedSha256: string;
  byteLength: number;
}> {
  const rawBuffer = await readEvidenceFromVault({
    storageDriver: params.storageDriver,
    bucketName: params.bucketName,
    objectKey: params.objectKey,
  });
  const recomputedSha256 = computeSha256Hex(rawBuffer);
  return {
    intact: recomputedSha256.toLowerCase() === params.expectedSha256.toLowerCase(),
    recomputedSha256,
    byteLength: rawBuffer.byteLength,
  };
}
