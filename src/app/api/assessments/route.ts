import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  evaluateObjectiveCapability,
  validateAssessorAuthority,
} from "@/lib/cobit-engine";

const EvaluatePayloadSchema = z.object({
  objectiveId: z.string().min(4),
  assessedOrgCode: z.string().min(2),
  assessorOrgCode: z.string().default(ACTIVE_ORG_PROFILE.governanceUnitCode),
  targetCapabilityLevel: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
  ]),
  activities: z.array(
    z.object({
      activityId: z.string(),
      capabilityLevel: z.union([
        z.literal(2),
        z.literal(3),
        z.literal(4),
        z.literal(5),
      ]),
      weight: z.number().positive().default(1),
      respondentClaimScore: z.number().min(0).max(100),
      designExistenceScore: z.number().min(0).max(100),
      executionScore: z.number().min(0).max(100),
    })
  ),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = EvaluatePayloadSchema.parse(json);

    const authority = validateAssessorAuthority({
      assessorOrgCode: parsed.assessorOrgCode,
    });

    if (!authority.valid) {
      return NextResponse.json(
        { error: "FORBIDDEN_ASSESSOR", message: authority.reason },
        { status: 403 }
      );
    }

    const evaluation = evaluateObjectiveCapability(
      parsed.objectiveId,
      parsed.targetCapabilityLevel,
      parsed.activities
    );

    return NextResponse.json({
      status: "OK",
      verifiedByGovernancePolicy: true,
      evaluation,
    });
  } catch (err) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", details: String(err) },
      { status: 400 }
    );
  }
}
