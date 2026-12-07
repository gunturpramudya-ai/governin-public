import { describe, expect, it } from "vitest";
import {
  buildAwsSigV4Headers,
  computeSha256Hex,
  sanitizeEvidenceFileName,
  validateEvidenceFileMeta,
} from "../s3-vault";

describe("S3 Evidence Vault & SHA-256 Cryptographic Engine", () => {
  it("computes exact 64-char SHA-256 hex digest for binary buffers", () => {
    const samplePdfBytes = Buffer.from("%PDF-1.7 Enterprise SOP Evidence Sample");
    const hash1 = computeSha256Hex(samplePdfBytes);
    const hash2 = computeSha256Hex(samplePdfBytes);

    expect(hash1).toHaveLength(64);
    expect(hash1).toBe(hash2);

    const alteredBytes = Buffer.from("%PDF-1.7 Enterprise SOP Evidence Tampered");
    expect(computeSha256Hex(alteredBytes)).not.toBe(hash1);
  });

  it("validates allowed PDF and Image MIME types and blocks executable or oversized files", () => {
    expect(
      validateEvidenceFileMeta({
        fileName: "SOP_Change_Management.pdf",
        mimeType: "application/pdf",
        sizeBytes: 512_000,
      }).valid
    ).toBe(true);

    expect(
      validateEvidenceFileMeta({
        fileName: "Screenshot_Jira_Ticket.png",
        mimeType: "image/png",
        sizeBytes: 1_200_000,
      }).valid
    ).toBe(true);

    expect(
      validateEvidenceFileMeta({
        fileName: "malware.exe",
        mimeType: "application/x-msdownload",
        sizeBytes: 1024,
      }).valid
    ).toBe(false);

    expect(
      validateEvidenceFileMeta({
        fileName: "huge.pdf",
        mimeType: "application/pdf",
        sizeBytes: 25 * 1024 * 1024,
      }).valid
    ).toBe(false);
  });

  it("sanitizes filenames against path traversal and special characters", () => {
    const sanitized = sanitizeEvidenceFileName("../../etc/Bukti UAT #1 (Final).pdf");
    expect(sanitized).toBe("Bukti_UAT_1_Final_.pdf");
    expect(sanitized).not.toContain("..");
    expect(sanitized).not.toContain("/");
  });

  it("generates deterministic AWS4-HMAC-SHA256 signed headers for S3 PUT", () => {
    const fixedDate = new Date("2026-12-07T01:30:00.000Z");
    const sampleHash =
      "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08";

    const signed = buildAwsSigV4Headers({
      method: "PUT",
      endpoint: "http://s3-vault:9000",
      region: "us-east-1",
      accessKey: "demo_s3_access",
      secretKey: "demo_s3_secret_2026",
      bucket: "cobit-evidence-vault",
      objectKey: "SEC/DSS05/sample_uar.pdf",
      payloadSha256: sampleHash,
      now: fixedDate,
    });

    expect(signed.url).toBe(
      "http://s3-vault:9000/cobit-evidence-vault/SEC/DSS05/sample_uar.pdf"
    );
    expect(signed.headers["x-amz-content-sha256"]).toBe(sampleHash);
    expect(signed.headers["x-amz-date"]).toBe("20261207T013000Z");
    expect(signed.headers.Authorization).toContain(
      "AWS4-HMAC-SHA256 Credential=demo_s3_access/20261207/us-east-1/s3/aws4_request"
    );
  });
});
