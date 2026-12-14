import { NextResponse } from "next/server";
import { getEmployeeSession } from "@/lib/auth/employee-session";
import { prisma } from "@/lib/prisma";
import { logAccess } from "@/lib/access-log";

function safeFileName(name: string) {
    const cleaned = name.replace(/[^\w.\- ]+/g, "_").trim().slice(0, 200);
    return cleaned || "medical-certificate";
}

// GET ?id=<certificate id>&inline=1: sariling medical certificate lang ng employee (hindi clinic-issued). View lang.
export async function GET(req: Request) {
    const session = await getEmployeeSession();
    if (!session) return new NextResponse("Forbidden", { status: 403 });

    const url = new URL(req.url);
    const certId = Number(url.searchParams.get("id")) || 0;
    if (!certId) return new NextResponse("Bad request", { status: 400 });
    if (url.searchParams.get("inline") !== "1") return new NextResponse("Forbidden", { status: 403 });
    const employeeId = Number(session.employeeId);

    const rows = await prisma.$queryRaw<{ file_name: string; mime_type: string; file_data: Buffer }[]>`
        SELECT file_name, mime_type, file_data
        FROM employee_medical_certificates
        WHERE id = ${certId} AND employee_id = ${employeeId} AND archived_at IS NULL AND (source IS NULL OR source <> 'clinic')
        LIMIT 1
    `;
    const cert = rows[0];
    if (!cert) return new NextResponse("Not found", { status: 404 });

    await logAccess(
        { userId: employeeId, role: "employee", name: String(session.employeeNumber ?? "") },
        "employee_health_record",
        employeeId,
        "view",
        "medical certificate viewed in employee portal",
    );

    return new NextResponse(new Uint8Array(cert.file_data), {
        headers: {
            "Content-Type": cert.mime_type,
            "Content-Disposition": `inline; filename="${safeFileName(cert.file_name)}"`,
            "Cache-Control": "private, no-store",
        },
    });
}