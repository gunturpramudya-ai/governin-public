import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  isGovernanceOperator,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit-logger";
import { buildBaselineMultiLevelScores } from "@/lib/db-bootstrap";
import { GUIDED_QUESTIONS_SEED } from "@/lib/seed-data";
import {
  normalizeQuestionInput,
  QuestionBankItem,
} from "@/lib/question-bank";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const customRows = await prisma.governanceCustomQuestion.findMany({
      orderBy: { createdAt: "desc" },
    });

    const overrideMap = new Map(
      customRows.map((row) => [row.activityId, row])
    );

    const merged: QuestionBankItem[] = [
      ...GUIDED_QUESTIONS_SEED.map((seedQ) => {
        const ov = overrideMap.get(seedQ.activityId);
        if (!ov) {
          return {
            ...seedQ,
            isCustomAdded: false,
          };
        }
        return {
          ...seedQ,
          objectiveId: ov.objectiveId,
          domain: ov.domain as QuestionBankItem["domain"],
          objectiveName: ov.objectiveName,
          practiceId: ov.practiceId,
          capabilityLevel: ov.capabilityLevel as QuestionBankItem["capabilityLevel"],
          targetLevel: ov.targetLevel as QuestionBankItem["targetLevel"],
          functionalScopeId: ov.functionalScopeId,
          targetOrgCodes: ov.targetOrgCodes,
          respondentRoleLabel: ov.respondentRoleLabel,
          respondentQuote: ov.respondentQuote,
          standardText: ov.standardText,
          translatedPrompt: ov.translatedPrompt,
          evidenceChecklist: ov.evidenceChecklist,
          evidenceItems: ov.evidenceItems,
          sampleClaimScore: ov.sampleClaimScore,
          sampleDesignScore: ov.sampleDesignScore,
          sampleExecutionScore: ov.sampleExecutionScore,
          isCustomAdded: false,
        };
      }),
      ...customRows
        .filter(
          (row) =>
            !GUIDED_QUESTIONS_SEED.some((s) => s.activityId === row.activityId)
        )
        .map((row) => ({
          activityId: row.activityId,
          objectiveId: row.objectiveId,
          domain: row.domain as QuestionBankItem["domain"],
          objectiveName: row.objectiveName,
          practiceId: row.practiceId,
          capabilityLevel: row.capabilityLevel as QuestionBankItem["capabilityLevel"],
          targetLevel: row.targetLevel as QuestionBankItem["targetLevel"],
          functionalScopeId: row.functionalScopeId,
          targetOrgCodes: row.targetOrgCodes,
          respondentRoleLabel: row.respondentRoleLabel,
          respondentQuote: row.respondentQuote,
          standardText: row.standardText,
          translatedPrompt: row.translatedPrompt,
          evidenceChecklist: row.evidenceChecklist,
          evidenceItems: row.evidenceItems,
          sampleClaimScore: row.sampleClaimScore,
          sampleDesignScore: row.sampleDesignScore,
          sampleExecutionScore: row.sampleExecutionScore,
          isCustomAdded: true,
        })),
    ];

    return NextResponse.json({
      totalQuestions: merged.length,
      customCount: customRows.length,
      questions: merged,
    });
  } catch (err) {
    console.error("GET /api/question-bank error:", err);
    return NextResponse.json(
      { error: "FAILED_TO_LOAD_QUESTION_BANK", details: String(err) },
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
        message:
          "Hanya operator Governance & Policy yang berwenang menambah atau mengubah butir pertanyaan di Bank Pertanyaan COBIT 2019.",
      },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    if (!String(body?.translatedPrompt || "").trim()) {
      return NextResponse.json(
        {
          error: "VALIDATION_ERROR",
          message: "Kalimat pertanyaan wawancara / survei tidak boleh kosong.",
        },
        { status: 400 }
      );
    }

    const normalized = normalizeQuestionInput({
      activityId: body.activityId,
      objectiveId: body.objectiveId,
      objectiveName: body.objectiveName,
      practiceId: body.practiceId,
      capabilityLevel: body.capabilityLevel,
      targetLevel: body.targetLevel,
      functionalScopeId: body.functionalScopeId,
      targetOrgCodes: body.targetOrgCodes,
      respondentRoleLabel: body.respondentRoleLabel,
      respondentQuote: body.respondentQuote,
      standardText: body.standardText,
      translatedPrompt: body.translatedPrompt,
      evidenceChecklist: body.evidenceChecklist,
      evidenceItems: body.evidenceItems,
      sampleClaimScore: body.sampleClaimScore,
      sampleDesignScore: body.sampleDesignScore,
      sampleExecutionScore: body.sampleExecutionScore,
      isCustomAdded: body.isCustomAdded ?? true,
    });

    const beforeRow = await prisma.governanceCustomQuestion.findUnique({
      where: { activityId: normalized.activityId },
    });

    const saved = await prisma.governanceCustomQuestion.upsert({
      where: { activityId: normalized.activityId },
      update: {
        objectiveId: normalized.objectiveId,
        domain: normalized.domain,
        objectiveName: normalized.objectiveName,
        practiceId: normalized.practiceId,
        capabilityLevel: normalized.capabilityLevel,
        targetLevel: normalized.targetLevel,
        functionalScopeId: normalized.functionalScopeId,
        targetOrgCodes: normalized.targetOrgCodes,
        respondentRoleLabel: normalized.respondentRoleLabel,
        respondentQuote: normalized.respondentQuote,
        standardText: normalized.standardText,
        translatedPrompt: normalized.translatedPrompt,
        evidenceChecklist: normalized.evidenceChecklist,
        evidenceItems: normalized.evidenceItems,
        sampleClaimScore: normalized.sampleClaimScore,
        sampleDesignScore: normalized.sampleDesignScore,
        sampleExecutionScore: normalized.sampleExecutionScore,
        updatedBy: user.email,
      },
      create: {
        activityId: normalized.activityId,
        objectiveId: normalized.objectiveId,
        domain: normalized.domain,
        objectiveName: normalized.objectiveName,
        practiceId: normalized.practiceId,
        capabilityLevel: normalized.capabilityLevel,
        targetLevel: normalized.targetLevel,
        functionalScopeId: normalized.functionalScopeId,
        targetOrgCodes: normalized.targetOrgCodes,
        respondentRoleLabel: normalized.respondentRoleLabel,
        respondentQuote: normalized.respondentQuote,
        standardText: normalized.standardText,
        translatedPrompt: normalized.translatedPrompt,
        evidenceChecklist: normalized.evidenceChecklist,
        evidenceItems: normalized.evidenceItems,
        sampleClaimScore: normalized.sampleClaimScore,
        sampleDesignScore: normalized.sampleDesignScore,
        sampleExecutionScore: normalized.sampleExecutionScore,
        isCustomAdded: !GUIDED_QUESTIONS_SEED.some(
          (s) => s.activityId === normalized.activityId
        ),
        updatedBy: user.email,
      },
    });

    // Ensure CobitObjective, CobitPractice, CobitActivity, and GovernanceActivityState exist in PostgreSQL
    await prisma.cobitObjective.upsert({
      where: { id: normalized.objectiveId },
      update: {
        name: normalized.objectiveName,
        domain: normalized.domain,
      },
      create: {
        id: normalized.objectiveId,
        domain: normalized.domain,
        name: normalized.objectiveName,
        purpose: `Kontrol tata kelola COBIT 2019 untuk ${normalized.objectiveName}`,
        defaultTargetLvl: normalized.targetLevel,
      },
    });

    await prisma.cobitPractice.upsert({
      where: { id: normalized.practiceId },
      update: { name: normalized.practiceId },
      create: {
        id: normalized.practiceId,
        objectiveId: normalized.objectiveId,
        name: `Practice ${normalized.practiceId}`,
        description: normalized.standardText,
      },
    });

    await prisma.cobitActivity.upsert({
      where: { id: normalized.activityId },
      update: {
        functionalScopeId: normalized.functionalScopeId,
        translatedPrompt: normalized.translatedPrompt,
        evidenceChecklist: normalized.evidenceChecklist,
        targetOrgCodes: normalized.targetOrgCodes,
      },
      create: {
        id: normalized.activityId,
        practiceId: normalized.practiceId,
        functionalScopeId: normalized.functionalScopeId,
        capabilityLevel: normalized.capabilityLevel,
        standardText: normalized.standardText,
        translatedPrompt: normalized.translatedPrompt,
        evidenceChecklist: normalized.evidenceChecklist,
        targetOrgCodes: normalized.targetOrgCodes,
      },
    });

    const existingState = await prisma.governanceActivityState.findUnique({
      where: { activityId: normalized.activityId },
    });

    if (existingState) {
      await prisma.governanceActivityState.update({
        where: { activityId: normalized.activityId },
        data: {
          objectiveId: normalized.objectiveId,
          functionalScopeId: normalized.functionalScopeId,
          targetLevel: normalized.targetLevel,
        },
      });
    } else {
      await prisma.governanceActivityState.create({
        data: {
          activityId: normalized.activityId,
          objectiveId: normalized.objectiveId,
          functionalScopeId: normalized.functionalScopeId,
          targetLevel: normalized.targetLevel,
          targetRationale: `Ditambahkan oleh ${user.unitCode} melalui Editor Bank Pertanyaan COBIT 2019`,
          claimScore: normalized.sampleClaimScore,
          levelScoresJson: buildBaselineMultiLevelScores(
            normalized
          ) as unknown as Prisma.InputJsonValue,
        },
      });
    }

    await writeAuditLog({
      actorEmail: user.email,
      actorUnit: user.unitCode,
      action: beforeRow ? "EDIT_COBIT_QUESTION" : "CREATE_COBIT_QUESTION",
      entityType: "GovernanceCustomQuestion",
      entityId: saved.activityId,
      beforeState: beforeRow
        ? {
            objectiveId: beforeRow.objectiveId,
            translatedPrompt: beforeRow.translatedPrompt,
            targetOrgCodes: beforeRow.targetOrgCodes,
            targetLevel: beforeRow.targetLevel,
          }
        : null,
      afterState: {
        objectiveId: saved.objectiveId,
        translatedPrompt: saved.translatedPrompt,
        targetOrgCodes: saved.targetOrgCodes,
        targetLevel: saved.targetLevel,
      },
    });

    return NextResponse.json({
      status: "OK",
      item: {
        ...saved,
        isCustomAdded: !GUIDED_QUESTIONS_SEED.some(
          (s) => s.activityId === saved.activityId
        ),
      },
    });
  } catch (err) {
    console.error("POST /api/question-bank error:", err);
    return NextResponse.json(
      { error: "SAVE_QUESTION_FAILED", details: String(err) },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = await verifySessionToken(token);

  if (!user || !isGovernanceOperator(user.role)) {
    return NextResponse.json(
      {
        error: "FORBIDDEN",
        message: "Hanya operator Governance & Policy yang berwenang menghapus atau mereset pertanyaan.",
      },
      { status: 403 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const activityId = (searchParams.get("activityId") || "").trim();
    if (!activityId) {
      return NextResponse.json(
        { error: "MISSING_ACTIVITY_ID" },
        { status: 400 }
      );
    }

    const existing = await prisma.governanceCustomQuestion.findUnique({
      where: { activityId },
    });

    if (existing) {
      await prisma.governanceCustomQuestion.delete({
        where: { activityId },
      });
    }

    const isSeedItem = GUIDED_QUESTIONS_SEED.some(
      (s) => s.activityId === activityId
    );
    if (!isSeedItem) {
      await prisma.governanceActivityState
        .deleteMany({ where: { activityId } })
        .catch(() => undefined);
    }

    await writeAuditLog({
      actorEmail: user.email,
      actorUnit: user.unitCode,
      action: isSeedItem
        ? "RESET_COBIT_QUESTION_DEFAULT"
        : "DELETE_COBIT_QUESTION",
      entityType: "GovernanceCustomQuestion",
      entityId: activityId,
      beforeState: existing
        ? {
            objectiveId: existing.objectiveId,
            translatedPrompt: existing.translatedPrompt,
          }
        : null,
      afterState: { activityId, revertedToSeed: isSeedItem },
    });

    return NextResponse.json({
      status: "OK",
      activityId,
      revertedToSeed: isSeedItem,
    });
  } catch (err) {
    console.error("DELETE /api/question-bank error:", err);
    return NextResponse.json(
      { error: "DELETE_QUESTION_FAILED", details: String(err) },
      { status: 500 }
    );
  }
}
