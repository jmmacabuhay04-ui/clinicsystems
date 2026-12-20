import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { logAccess } from "@/lib/access-log";
import { clinicReleaseAt, isReleaseLocked } from "@/features/medical-certificates/release-hold";

type ExportRow = {
    kind: "student" | "employee";
    id: number;
    number: string;
    first_name: string;
    last_name: string;
    created_at: Date;
};

// CSV cell: may quotes kung kailangan, at may proteksyon laban sa formula injection
function csvCell(value: string) {
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return `"${safe.replace(/"/g, '""')}"`;
}

const fmt = (d: Date) =>
    new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", year: "numeric" }).format(d);

// GET: listahan ng clinic certificates na inisyu ng naka-login na doctor (CSV, kasama ang BOM para sa Excel)
export async function GET() {
    const session = await getSession();
    if (!session) return new NextResponse("Forbidden", { status: 403 });
    if (session.role !== "doctor") return new NextResponse("Forbidden", { status: 403 });

    const doctorId = Number(session.userId);
    const rows = await prisma.$queryRaw<ExportRow[]>`
        SELECT 'student' AS kind, c.id, s.student_number AS number, s.first_name, s.last_name, c.created_at
        FROM student_medical_certificates c
        JOIN students s ON s.student_id = c.student_id
        WHERE c.source = 'clinic'
          AND c.archived_at IS NULL
          AND s.archived_at IS NULL
          AND c.uploaded_by = ${doctorId}
        UNION ALL
        SELECT 'employee' AS kind, c.id, e.employee_number AS number, e.first_name, e.last_name, c.created_at
        FROM employee_medical_certificates c
        JOIN employees e ON e.employee_id = c.employee_id
        WHERE c.source = 'clinic'
          AND c.archived_at IS NULL
          AND e.archived_at IS NULL
          AND c.uploaded_by = ${doctorId}
        ORDER BY created_at DESC
    `;

    const header = ["Issued Date", "Available Date", "Status", "Patient Type", "ID Number", "Last Name", "First Name", "Record Ref."];
    const lines = rows.map((r) => {
        const issued = new Date(r.created_at);
        const releaseAt = clinicReleaseAt(issued);
        const locked = isReleaseLocked(releaseAt);
        return [
            fmt(issued),
            locked ? fmt(releaseAt) : "",
            locked ? "Not yet available" : "Available",
            r.kind === "student" ? "Student" : "Employee",
            r.number,
            r.last_name,
            r.first_name,
            `${r.kind === "student" ? "S" : "E"}-${r.id}`,
        ]
            .map(csvCell)
            .join(",");
    });
    const csv = "\uFEFF" + [header.map(csvCell).join(","), ...lines].join("\r\n");

    await logAccess(
        { userId: doctorId, role: session.role },
        "student_health_record",
        null,
        "export",
        `issued medical certificates exported to Excel (${rows.length} rows)`,
    );

    const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
    return new NextResponse(csv, {
        headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="issued-medical-certificates-${date}.csv"`,
            "Cache-Control": "no-store",
        },
    });
}