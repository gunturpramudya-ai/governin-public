import { PrismaClient } from "@prisma/client";
import { ACTIVE_ORG_PROFILE } from "../src/config/active-profile";
import {
  ENTERPRISE_CHARTER_UNITS,
  FUNCTIONAL_SCOPES_SEED,
  GUIDED_QUESTIONS_SEED,
} from "../src/lib/seed-data";
import { DEPARTMENT_ACCOUNTS } from "../src/lib/auth";
import { DEFAULT_ENTERPRISE_DESIGN_FACTORS } from "../src/lib/design-factors";
import { ensureGovernanceDbSeeded } from "../src/lib/db-bootstrap";

const prisma = new PrismaClient();

async function main() {
  console.log(
    `1. Seeding Active Profile [${ACTIVE_ORG_PROFILE.profileId}] -> ${ACTIVE_ORG_PROFILE.orgLegalName} (${ACTIVE_ORG_PROFILE.primaryCharterNumber})...`
  );

  const activeVersion = await prisma.orgStructureVersion.upsert({
    where: { skepNumber: ACTIVE_ORG_PROFILE.primaryCharterNumber },
    update: {
      title: ACTIVE_ORG_PROFILE.primaryCharterTitle,
      isActive: true,
    },
    create: {
      skepNumber: ACTIVE_ORG_PROFILE.primaryCharterNumber,
      title: ACTIVE_ORG_PROFILE.primaryCharterTitle,
      effectiveDate: new Date(
        `${ACTIVE_ORG_PROFILE.primaryCharterDate}T00:00:00.000Z`
      ),
      isActive: true,
    },
  });

  console.log("2. Seeding Decoupled Functional Scopes...");
  for (const fs of FUNCTIONAL_SCOPES_SEED) {
    await prisma.functionalScope.upsert({
      where: { id: fs.id },
      update: {
        name: fs.name,
        description: fs.description,
        cobitCodes: fs.cobitObjectives,
      },
      create: {
        id: fs.id,
        name: fs.name,
        description: fs.description,
        cobitCodes: fs.cobitObjectives,
      },
    });
  }

  console.log(
    `3. Seeding ${ENTERPRISE_CHARTER_UNITS.length} Organization Units & Mandates...`
  );
  const codeToId = new Map<string, string>();
  for (const unit of ENTERPRISE_CHARTER_UNITS) {
    const parentId = unit.parentCode ? codeToId.get(unit.parentCode) ?? null : null;
    const charterSummary = unit.tupoksiItems
      .map((item, idx) => `${idx + 1}. ${item}`)
      .join("\n");

    const saved = await prisma.orgUnit.upsert({
      where: {
        orgVersionId_code: {
          orgVersionId: activeVersion.id,
          code: unit.code,
        },
      },
      update: {
        name: unit.name,
        unitType: unit.unitType,
        threeLinesRole: unit.threeLinesRole,
        tupoksiSummary: charterSummary,
        parentId,
      },
      create: {
        orgVersionId: activeVersion.id,
        code: unit.code,
        name: unit.name,
        unitType: unit.unitType,
        threeLinesRole: unit.threeLinesRole,
        tupoksiSummary: charterSummary,
        parentId,
      },
    });
    codeToId.set(unit.code, saved.id);

    for (const fsId of unit.functionalScopeIds) {
      await prisma.orgFunctionalMandate.upsert({
        where: {
          orgUnitId_functionalScopeId: {
            orgUnitId: saved.id,
            functionalScopeId: fsId,
          },
        },
        update: { isPrimaryOwner: true },
        create: {
          orgUnitId: saved.id,
          functionalScopeId: fsId,
          isPrimaryOwner: true,
        },
      });
    }
  }

  console.log(`4. Seeding ${DEPARTMENT_ACCOUNTS.length} Department Accounts...`);
  for (const acc of DEPARTMENT_ACCOUNTS) {
    const orgUnitId = codeToId.get(acc.unitCode);
    if (!orgUnitId) continue;
    await prisma.user.upsert({
      where: { email: acc.email },
      update: {
        fullName: acc.fullName,
        jobTitle: acc.jobTitle,
        orgUnitId,
        isAssessor: acc.role === "GOV_POLICY_ADMIN",
      },
      create: {
        email: acc.email,
        fullName: acc.fullName,
        jobTitle: acc.jobTitle,
        orgUnitId,
        isAssessor: acc.role === "GOV_POLICY_ADMIN",
      },
    });
  }

  console.log(`5. Seeding ${GUIDED_QUESTIONS_SEED.length} COBIT 2019 Activities...`);
  for (const q of GUIDED_QUESTIONS_SEED) {
    await prisma.cobitObjective.upsert({
      where: { id: q.objectiveId },
      update: { name: q.objectiveName, domain: q.domain },
      create: {
        id: q.objectiveId,
        domain: q.domain,
        name: q.objectiveName,
        purpose: `Kontrol tata kelola prioritas untuk ${q.objectiveName}`,
        defaultTargetLvl: q.targetLevel,
      },
    });

    await prisma.cobitPractice.upsert({
      where: { id: q.practiceId },
      update: { name: q.practiceId },
      create: {
        id: q.practiceId,
        objectiveId: q.objectiveId,
        name: `Practice ${q.practiceId}`,
        description: q.standardText,
      },
    });

    await prisma.cobitActivity.upsert({
      where: { id: q.activityId },
      update: {
        functionalScopeId: q.functionalScopeId,
        translatedPrompt: q.translatedPrompt,
        evidenceChecklist: q.evidenceChecklist,
        targetOrgCodes: q.targetOrgCodes,
      },
      create: {
        id: q.activityId,
        practiceId: q.practiceId,
        functionalScopeId: q.functionalScopeId,
        capabilityLevel: q.capabilityLevel,
        standardText: q.standardText,
        translatedPrompt: q.translatedPrompt,
        evidenceChecklist: q.evidenceChecklist,
        targetOrgCodes: q.targetOrgCodes,
      },
    });
  }

  console.log("6. Seeding Active COBIT 2019 Design Factors Profile...");
  await prisma.designFactorProfile.upsert({
    where: { code: ACTIVE_ORG_PROFILE.designFactorProfileCode },
    update: {
      name: `${ACTIVE_ORG_PROFILE.orgShortName} (${ACTIVE_ORG_PROFILE.primaryCharterNumber})`,
      factorsJson: DEFAULT_ENTERPRISE_DESIGN_FACTORS as unknown as object,
      updatedBy: ACTIVE_ORG_PROFILE.governanceUnitCode,
    },
    create: {
      code: ACTIVE_ORG_PROFILE.designFactorProfileCode,
      name: `${ACTIVE_ORG_PROFILE.orgShortName} (${ACTIVE_ORG_PROFILE.primaryCharterNumber})`,
      factorsJson: DEFAULT_ENTERPRISE_DESIGN_FACTORS as unknown as object,
      updatedBy: ACTIVE_ORG_PROFILE.governanceUnitCode,
    },
  });

  console.log(
    "7. Synchronizing Operational Multi-User Tables & WORM AuditLog Trigger..."
  );
  await ensureGovernanceDbSeeded(true);

  await prisma.$executeRawUnsafe(`
    CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
    RETURNS TRIGGER AS $$
    BEGIN
      RAISE EXCEPTION 'TAMPER_PROTECTION: Table AuditLog is strictly append-only. UPDATE and DELETE are prohibited.';
    END;
    $$ LANGUAGE plpgsql;
  `);
  await prisma.$executeRawUnsafe(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_trigger WHERE tgname = 'trg_audit_log_immutable'
      ) THEN
        CREATE TRIGGER trg_audit_log_immutable
        BEFORE UPDATE OR DELETE ON "AuditLog"
        FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();
      END IF;
    END $$;
  `);

  const govAcc =
    DEPARTMENT_ACCOUNTS.find((a) => a.role === "GOV_POLICY_ADMIN") ??
    DEPARTMENT_ACCOUNTS[0];

  await prisma.auditLog.create({
    data: {
      actorEmail: govAcc.email,
      actorUnit: ACTIVE_ORG_PROFILE.governanceUnitCode,
      action: "SEED_ACTIVE_ORG_PROFILE",
      entityType: "OrgStructureVersion",
      entityId: ACTIVE_ORG_PROFILE.primaryCharterNumber,
      afterState: {
        profileId: ACTIVE_ORG_PROFILE.profileId,
        isCustomLocalProfile: ACTIVE_ORG_PROFILE.isCustomLocalProfile,
        unitsSeeded: ENTERPRISE_CHARTER_UNITS.length,
        activitiesSeeded: GUIDED_QUESTIONS_SEED.length,
      },
    },
  });

  console.log(
    `Seeding Governin v3.7 selesai -> Active Profile: ${ACTIVE_ORG_PROFILE.profileId} (${ACTIVE_ORG_PROFILE.orgShortName}).`
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
