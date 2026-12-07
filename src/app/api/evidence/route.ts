import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  isGovernanceOperator,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit-logger";
import {
  computeSha256Hex,
  sanitizeEvidenceFileName,
  uploadEvidenceToVault,
  validateEvidenceFileMeta,
} from "@/lib/s3-vault";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const unitCode = searchParams.get("unit");
    const objectiveId = searchParams.get("objectiveId");
    const activityId = searchParams.get("activityId");
    const capaId = searchParams.get("capaId");
    const category = searchParams.get("category");
    const q = (searchParams.get("q") || "").trim();

    const whereClause: Record<string, unknown> = {};
    if (unitCode && unitCode !== "ALL") {
      whereClause.unitCode = unitCode.toUpperCase();
    }
    if (objectiveId && objectiveId !== "ALL") {
      whereClause.objectiveId = objectiveId.toUpperCase();
    }
    if (activityId) {
      whereClause.activityId = activityId;
    }
    if (capaId) {
      whereClause.capaId = capaId;
    }
    if (category && category !== "ALL") {
      whereClause.evidenceCategory = category;
    }
    if (q) {
      whereClause.OR = [
        { originalName: { contains: q, mode: "insensitive" } },
        { sha256Hash: { contains: q, mode: "insensitive" } },
        { objectiveId: { contains: q, mode: "insensitive" } },
        { unitCode: { contains: q, mode: "insensitive" } },
        { notes: { contains: q, mode: "insensitive" } },
      ];
    }

    const [items, allStats] = await Promise.all([
      prisma.evidenceVaultFile.findMany({
        where: whereClause,
        orderBy: { createdAt: "desc" },
        take: 250,
      }),
      prisma.evidenceVaultFile.findMany({
        select: {
          sizeBytes: true,
          storageDriver: true,
          verifiedByGpo: true,
          mimeType: true,
        },
      }),
    ]);

    const totalBytes = allStats.reduce((s, r) => s + r.sizeBytes, 0);
    const minioCount = allStats.filter(
      (r) => r.storageDriver === "MINIO_S3"
    ).length;
    const verifiedCount = allStats.filter((r) => r.verifiedByGpo).length;
    const pdfCount = allStats.filter(
      (r) => r.mimeType === "application/pdf"
    ).length;
    const imageCount = allStats.filter((r) =>
      r.mimeType.startsWith("image/")
    ).length;

    return NextResponse.json({
      summary: {
        totalFiles: allStats.length,
        totalBytes,
        minioCount,
        verifiedCount,
        pdfCount,
        imageCount,
      },
      items: items.map((it) => ({
        ...it,
        createdAt: it.createdAt.toISOString(),
        verifiedAt: it.verifiedAt ? it.verifiedAt.toISOString() : null,
      })),
    });
  } catch (err) {
    console.error("GET /api/evidence error:", err);
    return NextResponse.json(
      { error: "FAILED_TO_FETCH_EVIDENCE", details: String(err) },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const magicToken = String(formData.get("magicToken") || "").trim();

    const cookieStore = cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const sessionUser = await verifySessionToken(token);

    if (!sessionUser && !magicToken) {
      return NextResponse.json(
        {
          error: "UNAUTHORIZED",
          message: "Silakan login menggunakan akun unit kerja terlebih dahulu.",
        },
        { status: 401 }
      );
    }

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { error: "MISSING_FILE", message: "Pilih berkas PDF atau Gambar terlebih dahulu." },
        { status: 400 }
      );
    }

    const blob = file as File;
    const originalName = blob.name || "evidence.pdf";
    const mimeType = blob.type || "application/octet-stream";
    const sizeBytes = blob.size;

    const metaCheck = validateEvidenceFileMeta({
      fileName: originalName,
      mimeType,
      sizeBytes,
    });
    if (!metaCheck.valid) {
      return NextResponse.json(
        { error: "INVALID_FILE", message: metaCheck.reason },
        { status: 400 }
      );
    }

    const unitCode = String(
      formData.get("unitCode") || sessionUser?.unitCode || ACTIVE_ORG_PROFILE.governanceUnitCode
    )
      .trim()
      .toUpperCase();
    const objectiveId = String(formData.get("objectiveId") || "GENERAL")
      .trim()
      .toUpperCase();
    const activityIdRaw = String(formData.get("activityId") || "").trim();
    const capaIdRaw = String(formData.get("capaId") || "").trim();
    const evalLevel = Math.max(
      2,
      Math.min(5, Number(formData.get("evalLevel") || 2))
    );
    const evidenceCategory = String(
      formData.get("evidenceCategory") ||
        (capaIdRaw
          ? "CAPA_REMEDIATION"
          : isGovernanceOperator(sessionUser?.role)
          ? "INTERVIEW_VERIFIED"
          : "SURVEY_CLAIM")
    );
    const notesRaw = String(formData.get("notes") || "").trim();
    const clientSha256 = String(formData.get("clientSha256") || "")
      .trim()
      .toLowerCase();

    // Read binary & compute authoritative server-side SHA-256
    const arrayBuffer = await blob.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const sha256Hash = computeSha256Hex(buffer);

    if (clientSha256 && clientSha256 !== sha256Hash) {
      return NextResponse.json(
        {
          error: "CHECKSUM_MISMATCH",
          message:
            "Peringatan Integritas: Hash SHA-256 berkas berubah saat transmisi jaringan. Unggahan dibatalkan.",
        },
        { status: 422 }
      );
    }

    const safeName = sanitizeEvidenceFileName(originalName);
    const datePrefix = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const objectKey = `${unitCode}/${objectiveId}/${datePrefix}_${sha256Hash.slice(
      0,
      10
    )}_${safeName}`;

    const vaultRes = await uploadEvidenceToVault({
      objectKey,
      buffer,
      mimeType,
      sha256Hex: sha256Hash,
    });

    const actorEmail =
      sessionUser?.email ?? `magic-${magicToken.slice(0, 12)}@${ACTIVE_ORG_PROFILE.emailDomain}`;
    const actorUnit = sessionUser?.unitCode ?? unitCode;
    const autoVerified = isGovernanceOperator(sessionUser?.role);

    const saved = await prisma.evidenceVaultFile.create({
      data: {
        unitCode,
        objectiveId,
        activityId: activityIdRaw || null,
        capaId: capaIdRaw || null,
        evalLevel,
        evidenceCategory,
        originalName,
        mimeType,
        sizeBytes,
        sha256Hash,
        storageDriver: vaultRes.storageDriver,
        bucketName: vaultRes.bucketName,
        objectKey: vaultRes.objectKey,
        notes: notesRaw || null,
        uploadedByEmail: actorEmail,
        uploadedByUnit: actorUnit,
        verifiedByGpo: autoVerified,
        verifiedByEmail: autoVerified ? actorEmail : null,
        verifiedAt: autoVerified ? new Date() : null,
      },
    });

    // Link latest evidence URL & SHA-256 reference on GovernanceActivityState if activityId supplied
    if (activityIdRaw) {
      await prisma.governanceActivityState
        .update({
          where: { activityId: activityIdRaw },
          data: {
            respondentEvidenceUrl: `/api/evidence/${saved.id}/download`,
          },
        })
        .catch(() => undefined);
    }

    // Auto-advance CAPA ticket to EVIDENCE_UPLOADED when unit uploads CAPA remediation file
    if (capaIdRaw) {
      await prisma.governanceCapaTicket
        .updateMany({
          where: {
            id: capaIdRaw,
            status: { in: ["OPEN", "IN_PROGRESS"] },
          },
          data: {
            status: "EVIDENCE_UPLOADED",
            updatedBy: actorEmail,
          },
        })
        .catch(() => undefined);
    }

    await writeAuditLog({
      actorEmail,
      actorUnit,
      action: "UPLOAD_EVIDENCE_S3",
      entityType: "EvidenceVaultFile",
      entityId: saved.id,
      afterState: {
        unitCode: saved.unitCode,
        objectiveId: saved.objectiveId,
        activityId: saved.activityId,
        capaId: saved.capaId,
        originalName: saved.originalName,
        mimeType: saved.mimeType,
        sizeBytes: saved.sizeBytes,
        sha256Hash: saved.sha256Hash,
        storageDriver: saved.storageDriver,
        bucketName: saved.bucketName,
        objectKey: saved.objectKey,
      },
    });

    return NextResponse.json({
      status: "OK",
      endToEndHashMatched: clientSha256 ? clientSha256 === sha256Hash : true,
      item: {
        ...saved,
        createdAt: saved.createdAt.toISOString(),
        verifiedAt: saved.verifiedAt ? saved.verifiedAt.toISOString() : null,
      },
    });
  } catch (err) {
    console.error("POST /api/evidence error:", err);
    return NextResponse.json(
      { error: "UPLOAD_FAILED", message: "Gagal mengunggah berkas bukti.", details: String(err) },
      { status: 500 }
    );
  }
}
