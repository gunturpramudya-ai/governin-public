import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  isGovernanceOperator,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit-logger";
import { verifyEvidenceObjectIntegrity } from "@/lib/s3-vault";

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = await verifySessionToken(token);

  if (!user) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const markApproved = Boolean(body?.markApproved);

    if (markApproved && !isGovernanceOperator(user.role)) {
      return NextResponse.json(
        {
          error: "FORBIDDEN",
          message:
            `Hanya [${ACTIVE_ORG_PROFILE.governanceUnitCode}] ${ACTIVE_ORG_PROFILE.governanceUnitName} yang berwenang mengesahkan bukti wawancara.`,
        },
        { status: 403 }
      );
    }

    const record = await prisma.evidenceVaultFile.findUnique({
      where: { id: params.id },
    });
    if (!record) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    const check = await verifyEvidenceObjectIntegrity({
      storageDriver: record.storageDriver,
      bucketName: record.bucketName,
      objectKey: record.objectKey,
      expectedSha256: record.sha256Hash,
    });

    let updated = record;
    if (markApproved && check.intact) {
      updated = await prisma.evidenceVaultFile.update({
        where: { id: record.id },
        data: {
          verifiedByGpo: true,
          verifiedByEmail: user.email,
          verifiedAt: new Date(),
        },
      });
    }

    await writeAuditLog({
      actorEmail: user.email,
      actorUnit: user.unitCode,
      action: markApproved
        ? "APPROVE_EVIDENCE_GOV"
        : "VERIFY_EVIDENCE_SHA256",
      entityType: "EvidenceVaultFile",
      entityId: record.id,
      afterState: {
        originalName: record.originalName,
        expectedSha256: record.sha256Hash,
        recomputedSha256: check.recomputedSha256,
        intact: check.intact,
        verifiedByGpo: updated.verifiedByGpo,
      },
    });

    return NextResponse.json({
      status: "OK",
      intact: check.intact,
      expectedSha256: record.sha256Hash,
      recomputedSha256: check.recomputedSha256,
      byteLength: check.byteLength,
      item: {
        ...updated,
        createdAt: updated.createdAt.toISOString(),
        verifiedAt: updated.verifiedAt ? updated.verifiedAt.toISOString() : null,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "VERIFY_FAILED",
        message: "Gagal memverifikasi hash SHA-256 objek dari MinIO S3.",
        details: String(err),
      },
      { status: 500 }
    );
  }
}
