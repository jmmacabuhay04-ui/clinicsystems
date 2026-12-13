import { NextResponse } from "next/server";
import { getStudentSession } from "@/lib/auth/student-session";
import { prisma } from "@/lib/prisma";
import { logAccess } from "@/lib/access-log";

function safeFileName(name: string) {
    const cleaned = name.replace(/[^\w.\- ]+/g, "_").trim().slice(0, 200);
    return cleaned || "medical-certificate";
}

// GET ?id=<certificate id>[&inline=1]: sariling medical certificate lang ng estudyante (hindi clinic-issued).
export async function GET(req: Request) {
    const session = await getStudentSession();
    if (!session) return new NextResponse("Forbidden", { status: 403 });

    const url = new URL(req.url);
    const certId = Number(url.searchParams.get("id")) || 0;
    if (!certId) return new NextResponse("Bad request", { status: 400 });
    // View lang: walang download sa student portal
    if (url.searchParams.get("inline") !== "1") return new NextResponse("Forbidden", { status: 403 });
    const studentId = Number(session.userId);

    const rows = await prisma.$queryRaw<{ file_name: string; mime_type: string; file_data: Buffer }[]>`
        SELECT file_name, mime_type, file_data
        FROM student_medical_certificates
        WHERE id = ${certId} AND student_id = ${studentId} AND archived_at IS NULL AND (source IS NULL OR source <> 'clinic')
        LIMIT 1
    `;
    const cert = rows[0];
    if (!cert) return new NextResponse("Not found", { status: 404 });

    await logAccess(
        { userId: studentId, role: session.role, name: String(session.username ?? "") },
        "student_health_record",
        studentId,
        "view",
        "medical certificate viewed in student portal",
    );

    return new NextResponse(new Uint8Array(cert.file_data), {
        headers: {
            "Content-Type": cert.mime_type,
            "Content-Disposition": `inline; filename="${safeFileName(cert.file_name)}"`,
            "Cache-Control": "private, no-store",
        },
    });
}