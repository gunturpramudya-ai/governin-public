import { NextResponse } from "next/server";
import { z } from "zod";

const SurveySubmitSchema = z.object({
  magicLinkToken: z.string().min(8),
  respondentEmail: z.string().email(),
  answers: z.array(
    z.object({
      activityId: z.string(),
      claimScore: z.number().min(0).max(100),
      notes: z.string().optional(),
      evidenceUrl: z.string().url().optional(),
    })
  ),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const payload = SurveySubmitSchema.parse(body);

    return NextResponse.json({
      status: "SURVEY_SUBMITTED",
      receivedCount: payload.answers.length,
      nextStep: "Jadwal verifikasi wawancara oleh Governance & Policy Department",
    });
  } catch (err) {
    return NextResponse.json(
      { error: "INVALID_SURVEY_PAYLOAD", details: String(err) },
      { status: 400 }
    );
  }
}
