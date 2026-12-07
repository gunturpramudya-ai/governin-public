import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import { NextResponse } from "next/server";
import { z } from "zod";
import { writeAuditLog } from "@/lib/audit-logger";
import {
  authenticateDepartmentAccount,
  createSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

const LoginSchema = z.object({
  email: z.string().min(2),
  password: z.string().min(4),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = LoginSchema.parse(body);

    const user = authenticateDepartmentAccount(email, password);
    if (!user) {
      return NextResponse.json(
        {
          error: "INVALID_CREDENTIALS",
          message:
            `Kode Unit Kerja / Email atau kata sandi tidak sesuai. Contoh Kode Unit: ${ACTIVE_ORG_PROFILE.units.map((u) => u.code).join(", ")}.`,
        },
        { status: 401 }
      );
    }

    await writeAuditLog({
      actorEmail: user.email,
      actorUnit: user.unitCode,
      action: "LOGIN_SESSION",
      entityType: "UserSession",
      entityId: user.unitCode,
      afterState: { role: user.role, unitName: user.unitName },
    });

    const token = await createSessionToken(user);
    const response = NextResponse.json({ status: "OK", user });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "BAD_REQUEST", message: "Masukkan Kode Unit Kerja atau Email beserta kata sandi." },
      { status: 400 }
    );
  }
}
