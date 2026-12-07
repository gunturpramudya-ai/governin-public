import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  canApproveRiskWaiver,
  isGovernanceOperator,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit-logger";
import {
  buildBaselineMultiLevelScores,
  ensureGovernanceDbSeeded,
} from "@/lib/db-bootstrap";
import {
  GUIDED_QUESTIONS_SEED,
  INITIAL_CAPA_SEED,
  INITIAL_SKEP_VERSIONS,
} from "@/lib/seed-data";
import { DEFAULT_ENTERPRISE_DESIGN_FACTORS } from "@/lib/design-factors";

export async function POST(request: Request) {
  try {
    await ensureGovernanceDbSeeded();

    const body = await request.json();
    const actionType = String(body?.action || "");

    const cookieStore = cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const sessionUser = await verifySessionToken(token);

    // Allow Magic-Link unauthenticated survey submissions specifically for SUBMIT_MAGIC_SURVEY
    if (!sessionUser && actionType !== "SUBMIT_MAGIC_SURVEY") {
      return NextResponse.json(
        { error: "UNAUTHORIZED", message: "Sesi berakhir. Silakan login kembali." },
        { status: 401 }
      );
    }

    const actorEmail = sessionUser?.email ?? String(body?.magicToken || `magic-link@${ACTIVE_ORG_PROFILE.emailDomain}`);
    const actorUnit = sessionUser?.unitCode ?? "MAGIC_LINK";

    // 1. SUBMIT_UNIT_SURVEY or SUBMIT_MAGIC_SURVEY
    if (actionType === "SUBMIT_UNIT_SURVEY" || actionType === "SUBMIT_MAGIC_SURVEY") {
      const items = Array.isArray(body.items) ? body.items : [];
      for (const item of items) {
        const activityId = String(item.activityId || "");
        const claimScore = Number(item.claimScore);
        if (!activityId || Number.isNaN(claimScore)) continue;

        const before = await prisma.governanceActivityState.findUnique({
          where: { activityId },
        });
        const updated = await prisma.governanceActivityState.update({
          where: { activityId },
          data: {
            claimScore: Math.max(0, Math.min(100, claimScore)),
            respondentEvidenceUrl: item.evidenceUrl
              ? String(item.evidenceUrl)
              : before?.respondentEvidenceUrl,
            respondentUpdatedBy: actorEmail,
          },
        });

        if (!before || before.claimScore !== updated.claimScore) {
          await writeAuditLog({
            actorEmail,
            actorUnit,
            action: "SUBMIT_UNIT_SURVEY",
            entityType: "GovernanceActivityState",
            entityId: activityId,
            beforeState: before
              ? { claimScore: before.claimScore }
              : null,
            afterState: {
              claimScore: updated.claimScore,
              evidenceUrl: updated.respondentEvidenceUrl,
            },
          });
        }
      }

      return NextResponse.json({ status: "OK", syncedAt: new Date().toISOString() });
    }

    // 2. SAVE_LEVEL_VERIFICATION (Strictly GPO)
    if (actionType === "SAVE_LEVEL_VERIFICATION") {
      if (!isGovernanceOperator(sessionUser?.role)) {
        return NextResponse.json(
          { error: "FORBIDDEN", message: `Hanya [${ACTIVE_ORG_PROFILE.governanceUnitCode}] yang berwenang menyimpan skor verifikasi wawancara.` },
          { status: 403 }
        );
      }

      const activityId = String(body.activityId || "");
      const evalLevel = Number(body.evalLevel) as 2 | 3 | 4 | 5;
      const patch = body.patch || {};

      const before = await prisma.governanceActivityState.findUnique({
        where: { activityId },
      });
      if (!before) {
        return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
      }

      const prevLevels = (before.levelScoresJson ?? {}) as Record<string, unknown>;
      const prevDim = (prevLevels[String(evalLevel)] ?? {}) as Record<string, unknown>;
      const nextDim = {
        ...prevDim,
        designScore: Number(patch.designScore ?? prevDim.designScore ?? 50),
        executionScore: Number(patch.executionScore ?? prevDim.executionScore ?? 50),
        checkedEvidenceIdx: Array.isArray(patch.checkedEvidenceIdx)
          ? patch.checkedEvidenceIdx
          : prevDim.checkedEvidenceIdx ?? [],
        notes:
          patch.notes !== undefined ? String(patch.notes) : String(prevDim.notes ?? ""),
      };

      const nextLevels = {
        ...prevLevels,
        [String(evalLevel)]: nextDim,
      };

      await prisma.governanceActivityState.update({
        where: { activityId },
        data: {
          levelScoresJson: nextLevels as Prisma.InputJsonValue,
          verifiedBy: actorEmail,
        },
      });

      await writeAuditLog({
        actorEmail,
        actorUnit,
        action: "VERIFY_INTERVIEW_SCORE",
        entityType: "GovernanceActivityState",
        entityId: `${activityId}:L${evalLevel}`,
        beforeState: prevDim,
        afterState: nextDim,
      });

      return NextResponse.json({ status: "OK", syncedAt: new Date().toISOString() });
    }

    // 3. SET_TARGET_LEVEL (Strictly GPO)
    if (actionType === "SET_TARGET_LEVEL") {
      if (!isGovernanceOperator(sessionUser?.role)) {
        return NextResponse.json(
          { error: "FORBIDDEN", message: `Hanya [${ACTIVE_ORG_PROFILE.governanceUnitCode}] yang berwenang menetapkan Target Direktorat.` },
          { status: 403 }
        );
      }

      const identifier = String(body.identifier || "");
      const scope = body.scope === "OBJECTIVE" ? "OBJECTIVE" : "ACTIVITY";
      const level = Math.max(1, Math.min(5, Number(body.level || 2)));
      const rationale = String(
        body.rationale || `Ditetapkan oleh ${ACTIVE_ORG_PROFILE.governanceUnitCode} pada Target Capability Level ${level}`
      );

      if (scope === "ACTIVITY") {
        const before = await prisma.governanceActivityState.findUnique({
          where: { activityId: identifier },
        });
        await prisma.governanceActivityState.update({
          where: { activityId: identifier },
          data: { targetLevel: level, targetRationale: rationale },
        });
        await writeAuditLog({
          actorEmail,
          actorUnit,
          action: "SET_TARGET_LEVEL",
          entityType: "GovernanceActivityState",
          entityId: identifier,
          beforeState: before
            ? { targetLevel: before.targetLevel, rationale: before.targetRationale }
            : null,
          afterState: { targetLevel: level, rationale },
        });
      } else {
        await prisma.governanceActivityState.updateMany({
          where: { objectiveId: identifier },
          data: { targetLevel: level, targetRationale: rationale },
        });
        await writeAuditLog({
          actorEmail,
          actorUnit,
          action: "SET_TARGET_LEVEL",
          entityType: "CobitObjective",
          entityId: identifier,
          afterState: { targetLevel: level, rationale },
        });
      }

      return NextResponse.json({ status: "OK", syncedAt: new Date().toISOString() });
    }

    // 4. UPDATE_DESIGN_FACTORS (Strictly GPO)
    if (actionType === "UPDATE_DESIGN_FACTORS") {
      if (!isGovernanceOperator(sessionUser?.role)) {
        return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
      }

      const designFactors = body.designFactors;
      const targetUpdates = Array.isArray(body.targetUpdates)
        ? body.targetUpdates
        : [];

      const prevDf = await prisma.designFactorProfile.findUnique({
        where: { code: ACTIVE_ORG_PROFILE.designFactorProfileCode },
      });

      await prisma.designFactorProfile.upsert({
        where: { code: ACTIVE_ORG_PROFILE.designFactorProfileCode },
        update: {
          factorsJson: designFactors as Prisma.InputJsonValue,
          updatedBy: actorEmail,
        },
        create: {
          code: ACTIVE_ORG_PROFILE.designFactorProfileCode,
          name: `${ACTIVE_ORG_PROFILE.orgShortName} (${ACTIVE_ORG_PROFILE.primaryCharterNumber})`,
          factorsJson: designFactors as Prisma.InputJsonValue,
          updatedBy: actorEmail,
        },
      });

      for (const tu of targetUpdates) {
        await prisma.governanceActivityState.updateMany({
          where: { objectiveId: String(tu.objectiveId) },
          data: {
            targetLevel: Number(tu.targetLevel),
            targetRationale: String(tu.targetRationale),
          },
        });
      }

      await writeAuditLog({
        actorEmail,
        actorUnit,
        action:
          targetUpdates.length > 0
            ? "APPLY_DESIGN_FACTOR_TARGETS"
            : "UPDATE_DESIGN_FACTORS",
        entityType: "DesignFactorProfile",
        entityId: ACTIVE_ORG_PROFILE.designFactorProfileCode,
        beforeState: prevDf?.factorsJson ?? null,
        afterState: {
          designFactors,
          appliedTargetCount: targetUpdates.length,
        },
      });

      return NextResponse.json({ status: "OK", syncedAt: new Date().toISOString() });
    }

    // 5. CREATE_CAPA (Strictly GPO)
    if (actionType === "CREATE_CAPA") {
      if (!isGovernanceOperator(sessionUser?.role)) {
        return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
      }

      const item = body.item;
      const created = await prisma.governanceCapaTicket.upsert({
        where: { id: String(item.id) },
        update: {
          finding: String(item.finding),
          recommendation: String(item.recommendation),
          status: item.status,
          updatedBy: actorEmail,
        },
        create: {
          id: String(item.id),
          objectiveId: String(item.objectiveId),
          activityId: String(item.activityId),
          functionalScopeId: String(item.functionalScopeId),
          unitName: String(item.unitName),
          unitCode: String(item.unitCode),
          severity: String(item.severity || "HIGH"),
          finding: String(item.finding),
          recommendation: String(item.recommendation),
          picEmail: String(item.picEmail),
          dueDate: String(item.dueDate),
          status: item.status || "OPEN",
          updatedBy: actorEmail,
        },
      });

      await writeAuditLog({
        actorEmail,
        actorUnit,
        action: "CREATE_CAPA_TICKET",
        entityType: "GovernanceCapaTicket",
        entityId: created.id,
        afterState: created,
      });

      return NextResponse.json({ status: "OK", syncedAt: new Date().toISOString() });
    }

    // 6. UPDATE_CAPA_STATUS
    if (actionType === "UPDATE_CAPA_STATUS") {
      const id = String(body.id || "");
      const nextStatus = String(body.status || "OPEN") as
        | "OPEN"
        | "IN_PROGRESS"
        | "EVIDENCE_UPLOADED"
        | "VERIFIED_CLOSED"
        | "RISK_WAIVED";

      if (nextStatus === "VERIFIED_CLOSED" && !isGovernanceOperator(sessionUser?.role)) {
        return NextResponse.json(
          { error: "FORBIDDEN", message: `Hanya [${ACTIVE_ORG_PROFILE.governanceUnitCode}] yang berwenang menutup tiket CAPA.` },
          { status: 403 }
        );
      }

      if (nextStatus === "RISK_WAIVED" && !canApproveRiskWaiver(sessionUser?.role)) {
        return NextResponse.json(
          { error: "FORBIDDEN", message: `Persetujuan Risk Waiver hanya untuk Direksi, Kepala Divisi, atau [${ACTIVE_ORG_PROFILE.governanceUnitCode}].` },
          { status: 403 }
        );
      }

      const before = await prisma.governanceCapaTicket.findUnique({
        where: { id },
      });
      if (!before) {
        return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
      }

      const waiverPatch = body.waiverPatch || {};
      const updated = await prisma.governanceCapaTicket.update({
        where: { id },
        data: {
          status: nextStatus,
          waiverReason:
            waiverPatch.waiverReason !== undefined
              ? String(waiverPatch.waiverReason)
              : before.waiverReason,
          waiverApprovedBy:
            waiverPatch.waiverApprovedBy !== undefined
              ? String(waiverPatch.waiverApprovedBy)
              : before.waiverApprovedBy,
          caDigitalSigned:
            waiverPatch.caDigitalSigned !== undefined
              ? Boolean(waiverPatch.caDigitalSigned)
              : before.caDigitalSigned,
          updatedBy: actorEmail,
        },
      });

      await writeAuditLog({
        actorEmail,
        actorUnit,
        action:
          nextStatus === "RISK_WAIVED"
            ? "APPROVE_RISK_WAIVER"
            : "UPDATE_CAPA_STATUS",
        entityType: "GovernanceCapaTicket",
        entityId: id,
        beforeState: { status: before.status },
        afterState: {
          status: updated.status,
          waiverApprovedBy: updated.waiverApprovedBy,
          caDigitalSigned: updated.caDigitalSigned,
        },
      });

      return NextResponse.json({ status: "OK", syncedAt: new Date().toISOString() });
    }

    // 7. SYNC_SKEP_VERSIONS (Strictly GPO)
    if (actionType === "SYNC_SKEP_VERSIONS") {
      if (!isGovernanceOperator(sessionUser?.role)) {
        return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
      }

      const skepVersions = Array.isArray(body.skepVersions)
        ? body.skepVersions
        : [];
      const activeSkepId = String(body.activeSkepId || "");

      for (const s of skepVersions) {
        await prisma.governanceSkepSnapshot.upsert({
          where: { id: String(s.id) },
          update: {
            skepNumber: String(s.skepNumber),
            title: String(s.title),
            effectiveDate: String(s.effectiveDate),
            status: String(s.status),
            isActive: String(s.id) === activeSkepId,
            unitsJson: s.units as Prisma.InputJsonValue,
            updatedBy: actorEmail,
          },
          create: {
            id: String(s.id),
            skepNumber: String(s.skepNumber),
            title: String(s.title),
            effectiveDate: String(s.effectiveDate),
            status: String(s.status),
            isActive: String(s.id) === activeSkepId,
            unitsJson: s.units as Prisma.InputJsonValue,
            updatedBy: actorEmail,
          },
        });
      }

      await writeAuditLog({
        actorEmail,
        actorUnit,
        action: "UPDATE_SKEP_STRUCTURE",
        entityType: "GovernanceSkepSnapshot",
        entityId: activeSkepId,
        afterState: {
          activeSkepId,
          versionCount: skepVersions.length,
        },
      });

      return NextResponse.json({ status: "OK", syncedAt: new Date().toISOString() });
    }

    // 8. RESET_BASELINE (Strictly GPO — AuditLog remains untouched because it is strictly Append-Only!)
    if (actionType === "RESET_BASELINE") {
      if (!isGovernanceOperator(sessionUser?.role)) {
        return NextResponse.json(
          { error: "FORBIDDEN", message: `Hanya [${ACTIVE_ORG_PROFILE.governanceUnitCode}] yang dapat mereset simulasi baseline.` },
          { status: 403 }
        );
      }

      await prisma.governanceActivityState.deleteMany({});
      await prisma.governanceCapaTicket.deleteMany({});
      await prisma.governanceSkepSnapshot.deleteMany({});
      await prisma.designFactorProfile.upsert({
        where: { code: ACTIVE_ORG_PROFILE.designFactorProfileCode },
        update: {
          factorsJson:
            DEFAULT_ENTERPRISE_DESIGN_FACTORS as unknown as Prisma.InputJsonValue,
          updatedBy: actorEmail,
        },
        create: {
          code: ACTIVE_ORG_PROFILE.designFactorProfileCode,
          name: `${ACTIVE_ORG_PROFILE.orgShortName} (${ACTIVE_ORG_PROFILE.primaryCharterNumber})`,
          factorsJson:
            DEFAULT_ENTERPRISE_DESIGN_FACTORS as unknown as Prisma.InputJsonValue,
          updatedBy: actorEmail,
        },
      });

      // Re-populate baseline rows
      for (const q of GUIDED_QUESTIONS_SEED) {
        const rationale =
          q.targetLevel >= 3
            ? "Target Prioritas Regulasi Ketat (DF5 Threat & DF6 Kepatuhan PKI/WebTrust / UU PDP / ISO 27001)"
            : "Target Baseline Tahun Pertama Direktorat Digital Business (Fondasi Managed Level 2)";
        await prisma.governanceActivityState.create({
          data: {
            activityId: q.activityId,
            objectiveId: q.objectiveId,
            functionalScopeId: q.functionalScopeId,
            targetLevel: q.targetLevel,
            targetRationale: rationale,
            claimScore: q.sampleClaimScore,
            levelScoresJson: buildBaselineMultiLevelScores(
              q
            ) as unknown as Prisma.InputJsonValue,
          },
        });
      }

      for (const c of INITIAL_CAPA_SEED) {
        await prisma.governanceCapaTicket.create({
          data: {
            id: c.id,
            objectiveId: c.objectiveId,
            activityId: c.activityId,
            functionalScopeId: c.functionalScopeId,
            unitName: c.unitName,
            unitCode: c.unitCode,
            severity: c.severity,
            finding: c.finding,
            recommendation: c.recommendation,
            picEmail: c.picEmail,
            dueDate: c.dueDate,
            status: c.status,
            waiverReason: c.waiverReason ?? null,
            waiverApprovedBy: c.waiverApprovedBy ?? null,
            caDigitalSigned: Boolean(c.caDigitalSigned),
          },
        });
      }

      for (let i = 0; i < INITIAL_SKEP_VERSIONS.length; i++) {
        const s = INITIAL_SKEP_VERSIONS[i];
        await prisma.governanceSkepSnapshot.create({
          data: {
            id: s.id,
            skepNumber: s.skepNumber,
            title: s.title,
            effectiveDate: s.effectiveDate,
            status: s.status,
            isActive: i === 0,
            unitsJson: s.units as unknown as Prisma.InputJsonValue,
          },
        });
      }

      await writeAuditLog({
        actorEmail,
        actorUnit,
        action: "RESET_BASELINE_STATE",
        entityType: "System",
        entityId: ACTIVE_ORG_PROFILE.primaryCharterNumber,
        afterState: { resetBy: actorEmail },
      });

      return NextResponse.json({ status: "OK", syncedAt: new Date().toISOString() });
    }

    return NextResponse.json(
      { error: "UNKNOWN_ACTION", message: `Aksi ${actionType} tidak dikenali.` },
      { status: 400 }
    );
  } catch (err) {
    console.error("POST /api/state/sync error:", err);
    return NextResponse.json(
      { error: "SYNC_FAILED", details: String(err) },
      { status: 500 }
    );
  }
}
