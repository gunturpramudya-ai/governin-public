import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  computeSha256Hex,
  readEvidenceFromVault,
  sanitizeEvidenceFileName,
} from "@/lib/s3-vault";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const record = await prisma.evidenceVaultFile.findUnique({
      where: { id: params.id },
    });

    if (!record) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: "Berkas bukti tidak ditemukan." },
        { status: 404 }
      );
    }

    const buffer = await readEvidenceFromVault({
      storageDriver: record.storageDriver,
      bucketName: record.bucketName,
      objectKey: record.objectKey,
    });

    const liveSha256 = computeSha256Hex(buffer);
    const forceAttachment =
      new URL(request.url).searchParams.get("download") === "1";
    const safeName = sanitizeEvidenceFileName(record.originalName);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": record.mimeType || "application/octet-stream",
        "Content-Length": String(buffer.byteLength),
        "Content-Disposition": `${
          forceAttachment ? "attachment" : "inline"
        }; filename="${safeName}"`,
        "X-Evidence-SHA256": liveSha256,
        "X-Evidence-Intact": String(
          liveSha256.toLowerCase() === record.sha256Hash.toLowerCase()
        ),
        "Cache-Control": "private, max-age=60",
      },
    });
  } catch (err) {
    console.error("GET /api/evidence/[id]/download error:", err);
    return NextResponse.json(
      {
        error: "STORAGE_READ_ERROR",
        message: "Gagal membaca berkas bukti dari MinIO S3 Vault.",
        details: String(err),
      },
      { status: 502 }
    );
  }
}
