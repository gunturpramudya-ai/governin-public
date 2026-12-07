import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  isGovernanceOperator,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit-logger";
import { computeBeritaAcaraSha256 } from "@/lib/berita-acara";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const unitCode = searchParams.get("unit");

    const rows = await prisma.officialBeritaAcara.findMany({
      where: unitCode && unitCode !== "ALL" ? { unitCode } : undefined,
      orderBy: { signedAt: "desc" },
    });

    return NextResponse.json({
      items: rows.map((r) => ({
        ...r,
        signedAt: r.signedAt.toISOString(),
        unitSignedAt: r.unitSignedAt ? r.unitSignedAt.toISOString() : null,
      })),
    });
  } catch (err) {
    return NextResponse.json(
      { error: "FAILED_TO_FETCH_BA", details: String(err) },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = await verifySessionToken(token);

  if (!user || !isGovernanceOperator(user.role)) {
    return NextResponse.json(
      {
        error: "FORBIDDEN",
        message: `Hanya [${ACTIVE_ORG_PROFILE.governanceUnitCode}] ${ACTIVE_ORG_PROFILE.governanceUnitName} yang berwenang menerbitkan Berita Acara Asesmen.`,
      },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const baNumber = String(body.baNumber || "").trim();
    const skepNumber = String(body.skepNumber || ACTIVE_ORG_PROFILE.primaryCharterNumber);
    const unitCode = String(body.unitCode || "").toUpperCase();
    const unitName = String(body.unitName || "");
    const assessorName = String(body.assessorName || user.fullName);
    const respondentPicName = String(body.respondentPicName || "");
    const respondentPicTitle = String(body.respondentPicTitle || "");
    const interviewDate = String(body.interviewDate || new Date().toISOString().slice(0, 10));
    const summaryNotes = body.summaryNotes ? String(body.summaryNotes) : null;
    const avgClaimScore = Number(body.avgClaimScore || 0);
    const avgVerifiedScore = Number(body.avgVerifiedScore || 0);
    const objectives = Array.isArray(body.objectives) ? body.objectives : [];
    const capas = Array.isArray(body.capas) ? body.capas : [];

    if (!baNumber || !unitCode || !respondentPicName) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "Nomor Berita Acara, Kode Unit, dan Nama Perwakilan Unit wajib diisi." },
        { status: 400 }
      );
    }

    const integritySha256 = await computeBeritaAcaraSha256({
      baNumber,
      skepNumber,
      unitCode,
      assessorEmail: user.email,
      interviewDate,
      avgClaimScore,
      avgVerifiedScore,
      objectives,
    });

    const saved = await prisma.officialBeritaAcara.upsert({
      where: { baNumber },
      update: {
        skepNumber,
        unitCode,
        unitName,
        assessorName,
        assessorEmail: user.email,
        respondentPicName,
        respondentPicTitle,
        interviewDate,
        summaryNotes,
        avgClaimScore,
        avgVerifiedScore,
        snapshotJson: { objectives, capas } as unknown as Prisma.InputJsonValue,
        integritySha256,
        tteSignedByGpo: true,
      },
      create: {
        baNumber,
        skepNumber,
        unitCode,
        unitName,
        assessorName,
        assessorEmail: user.email,
        respondentPicName,
        respondentPicTitle,
        interviewDate,
        summaryNotes,
        avgClaimScore,
        avgVerifiedScore,
        snapshotJson: { objectives, capas } as unknown as Prisma.InputJsonValue,
        integritySha256,
        tteSignedByGpo: true,
        tteSignedByUnit: unitCode === ACTIVE_ORG_PROFILE.governanceUnitCode,
        unitSignedByEmail: unitCode === ACTIVE_ORG_PROFILE.governanceUnitCode ? user.email : null,
        unitSignedAt: unitCode === ACTIVE_ORG_PROFILE.governanceUnitCode ? new Date() : null,
      },
    });

    await writeAuditLog({
      actorEmail: user.email,
      actorUnit: user.unitCode,
      action: "ISSUE_BERITA_ACARA",
      entityType: "OfficialBeritaAcara",
      entityId: saved.baNumber,
      afterState: {
        unitCode: saved.unitCode,
        avgVerifiedScore: saved.avgVerifiedScore,
        integritySha256: saved.integritySha256,
      },
    });

    return NextResponse.json({
      status: "OK",
      item: {
        ...saved,
        signedAt: saved.signedAt.toISOString(),
        unitSignedAt: saved.unitSignedAt ? saved.unitSignedAt.toISOString() : null,
      },
    });
  } catch (err) {
    console.error("POST /api/berita-acara error:", err);
    return NextResponse.json(
      { error: "FAILED_TO_SAVE_BA", details: String(err) },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = await verifySessionToken(token);

  if (!user) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const id = String(body.id || "");

    const existing = await prisma.officialBeritaAcara.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    // Allow unit itself, its Division Head, Direktur (DDB), or GPO to counter-sign acknowledgment
    const allowedCounterSign =
      user.unitCode === existing.unitCode ||
      user.role === "DIVISION_HEAD" ||
      user.role === "EXECUTIVE_DIRECTOR" ||
      user.role === "GOV_POLICY_ADMIN";

    if (!allowedCounterSign) {
      return NextResponse.json(
        {
          error: "FORBIDDEN",
          message: `Hanya akun unit [${existing.unitCode}], Kepala Divisi, atau Direksi yang dapat menandatangani persetujuan pihak kedua.`,
        },
        { status: 403 }
      );
    }

    const updated = await prisma.officialBeritaAcara.update({
      where: { id },
      data: {
        tteSignedByUnit: true,
        unitSignedByEmail: user.email,
        unitSignedAt: new Date(),
      },
    });

    await writeAuditLog({
      actorEmail: user.email,
      actorUnit: user.unitCode,
      action: "COUNTERSIGN_BERITA_ACARA",
      entityType: "OfficialBeritaAcara",
      entityId: updated.baNumber,
      beforeState: { tteSignedByUnit: existing.tteSignedByUnit },
      afterState: {
        tteSignedByUnit: true,
        unitSignedByEmail: user.email,
      },
    });

    return NextResponse.json({
      status: "OK",
      item: {
        ...updated,
        signedAt: updated.signedAt.toISOString(),
        unitSignedAt: updated.unitSignedAt ? updated.unitSignedAt.toISOString() : null,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: "COUNTERSIGN_FAILED", details: String(err) },
      { status: 500 }
    );
  }
}
