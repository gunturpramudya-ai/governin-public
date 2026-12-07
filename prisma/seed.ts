import { PrismaClient } from "@prisma/client";
import {
  FUNCTIONAL_SCOPES_SEED,
  GUIDED_QUESTIONS_SEED,
  ENTERPRISE_CHARTER_UNITS,
} from "../src/lib/seed-data";
import { DEPARTMENT_ACCOUNTS } from "../src/lib/auth";
import { DEFAULT_ENTERPRISE_DESIGN_FACTORS } from "../src/lib/design-factors";
import { ensureGovernanceDbSeeded } from "../src/lib/db-bootstrap";

const prisma = new PrismaClient();

async function main() {
  console.log("1. Seeding Organization Charter SK-DIR/010/IX/2026 (PT Nusantara Digital Tbk)...");
  const activeVersion = await prisma.orgStructureVersion.upsert({
    where: { skepNumber: "SK-DIR/010/IX/2026" },
    update: {
      title: "Struktur Organisasi PT Nusantara Digital Tbk — Digital Business Directorate",
      isActive: true,
    },
    create: {
      skepNumber: "SK-DIR/010/IX/2026",
      title: "Struktur Organisasi PT Nusantara Digital Tbk — Digital Business Directorate",
      effectiveDate: new Date("2026-09-01T00:00:00.000Z"),
      isActive: true,
    },
  });

  console.log("2. Seeding 15 Decoupled Functional Scopes...");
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

  console.log("3. Seeding 17 Organization Units & Functional Mandates...");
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

  console.log("4. Seeding 17 Sandbox Demo Accounts...");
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

  console.log("5. Seeding COBIT 2019 Objectives, Practices & Activities...");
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

  console.log("6. Seeding Default COBIT 2019 Design Factors Profile...");
  await prisma.designFactorProfile.upsert({
    where: { code: "NUSANTARA_DDB_2026" },
    update: {
      name: "Profil Enterprise PT Nusantara Digital Tbk (SK-DIR/010/IX/2026)",
      factorsJson: DEFAULT_ENTERPRISE_DESIGN_FACTORS as unknown as object,
      updatedBy: "GRC",
    },
    create: {
      code: "NUSANTARA_DDB_2026",
      name: "Profil Enterprise PT Nusantara Digital Tbk (SK-DIR/010/IX/2026)",
      factorsJson: DEFAULT_ENTERPRISE_DESIGN_FACTORS as unknown as object,
      updatedBy: "GRC",
    },
  });

  console.log("7. Seeding Multi-User Operational Tables & Installing WORM AuditLog Trigger...");
  await ensureGovernanceDbSeeded();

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

  const existingLogs = await prisma.auditLog.count();
  if (existingLogs === 0) {
    await prisma.auditLog.create({
      data: {
        actorEmail: "grc@nusantaradigital.example",
        actorUnit: "GRC",
        action: "INIT_GOVERNIN_PUBLIC_SANDBOX",
        entityType: "OrgStructureVersion",
        entityId: "SK-DIR/010/IX/2026",
        afterState: {
          edition: "Public Portfolio Edition v3.6",
          unitsSeeded: 17,
          activitiesSeeded: GUIDED_QUESTIONS_SEED.length,
          wormTrigger: "ACTIVE",
        },
      },
    });
  }

  console.log("Seeding Governin Public Edition v3.6 selesai.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
