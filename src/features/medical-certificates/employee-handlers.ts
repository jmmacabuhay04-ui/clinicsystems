import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { logAccess } from "@/lib/access-log";
import { buildCertificatePdf } from "./pdf";
import { BCAS_HEADER_HEIGHT, BCAS_HEADER_JPEG_BASE64, BCAS_HEADER_WIDTH } from "./header-image";
import { ALLOWED, MAX_BYTES, canUploadCertificates, safeFileName, text } from "./handlers";

// Medical certificate ng employee.
// Nurse: mag-upload lang. Doctor: mag-issue ng clinic certificate at mag-view (walang download ng upload ng nurse).
// Walang archive o delete para sa employee.

type Session = NonNullable<Awaited<ReturnType<typeof getSession>>>;
type Params = { params: Promise<{ employeeId: string }> };

function actorOf(session: Session) {
    return { userId: Number(session.userId), role: session.role, name: String(session.username ?? "") };
}

// POST ?clinic=1 (doctor): mag-issue ng clinic certificate (preview o save).
async function issueClinicCertificateInner(req: Request, id: number, session: Session) {
    let body: { purpose?: unknown; remarks?: unknown; specialty?: unknown; preview?: unknown };
    try {
        body = await req.json();
    } catch {
        return text("Bad request", 400);
    }
    const purpose = typeof body.purpose === "string" ? body.purpose.trim() : "";
    const remarks = typeof body.remarks === "string" ? body.remarks.trim() : "";
    const specialty = typeof body.specialty === "string" ? body.specialty.trim() : "";
    if (!purpose || purpose.length > 200 || remarks.length > 500) {
        return text("Purpose is required (max 200 characters). Remarks max 500 characters.", 400);
    }
    if (!specialty || specialty.length > 100) {
        return text("Specialty is required (max 100 characters).", 400);
    }
    const previewOnly = body.preview === true;

    const rows = await prisma.$queryRaw<
        {
            first_name: string;
            middle_name: string | null;
            last_name: string;
            employee_number: string;
            date_of_birth: Date | null;
            gender: string | null;
            department: string | null;
            position: string | null;
        }[]
    >`
        SELECT first_name, middle_name, last_name, employee_number, date_of_birth, gender, department, position
        FROM employees WHERE employee_id = ${id} AND archived_at IS NULL
    `;
    const e = rows[0];
    if (!e) return text("Not found", 404);

    // Diagnosis = complaint ng pinakabagong visit o case report ng employee (aktibo lang).
    const latestRows = await prisma.$queryRaw<{ complaint: string }[]>`
        SELECT complaint FROM (
            SELECT complaint, visit_date AS d, record_id AS id
            FROM employee_health_records WHERE employee_id = ${id} AND archived_at IS NULL
            UNION ALL
            SELECT complaint, report_date AS d, case_id AS id
            FROM health_case_reports WHERE employee_id = ${id} AND archived_at IS NULL
        ) x
        ORDER BY d DESC, id DESC
        LIMIT 1
    `;
    const diagnosis = latestRows[0]?.complaint?.trim() ?? "";

    const middle = e.middle_name?.trim() ? ` ${e.middle_name.trim().charAt(0)}.` : "";
    const fullName = `${e.first_name.trim()}${middle} ${e.last_name.trim()}`;
    const issued = new Date().toLocaleDateString("en-PH", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "Asia/Manila",
    });

    let age: number | null = null;
    if (e.date_of_birth) {
        const dob = e.date_of_birth;
        const now = new Date();
        age = now.getFullYear() - dob.getFullYear();
        const m = now.getMonth() - dob.getMonth();
        if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--;
    }
    const ageSex = `${age !== null ? `${age} Years Old` : "-"} of ${e.gender?.trim() || "-"}`;

    // Category ng employee: Employee - position - department
    const categoryDetail = [e.position?.trim(), e.department?.trim()].filter(Boolean).join(" - ");
    const category = categoryDetail ? `Employee - ${categoryDetail}` : "Employee";

    const pdf = buildCertificatePdf(
        [
            // Layout na tugma sa print copy (certificate-print-sheet.tsx).
            { text: "BATANGAS COLLEGE OF ARTS AND SCIENCES", size: 15, bold: true, align: "center", gap: 4 },
            { text: "School Clinic", size: 12, align: "center", gap: 22 },
            { text: "Health Clinic", size: 24, bold: true, align: "center", gap: 46 },
            { text: `DATE: ${issued}`, size: 11, align: "right", gap: 34 },
            { text: "MEDICAL CERTIFICATE", size: 17, bold: true, align: "center", gap: 46 },
            { text: `This is to certify that Mr. / Mrs. ${fullName}`, size: 12, gap: 16 },
            {
                text: `Age / Sex: ${ageSex} has been seen and examined on ${issued}${diagnosis ? ` and was diagnosed to have ${diagnosis}` : ""}.`,
                size: 12,
                gap: 16,
            },
            { text: `I therefore recommend ${remarks || "None"}.`, size: 12, gap: 16 },
            {
                text: `This certificate is being issued upon the request of the above mentioned name for ${purpose} (excluding legal matters).`,
                size: 10,
                gap: 110,
            },
            { text: "______________________________", size: 11, align: "right", gap: 4 },
            { text: specialty.toUpperCase(), size: 11, bold: true, align: "right", gap: 0 },
        ],
        {
            header: {
                jpeg: Buffer.from(BCAS_HEADER_JPEG_BASE64, "base64"),
                width: BCAS_HEADER_WIDTH,
                height: BCAS_HEADER_HEIGHT,
                drawWidth: 80,
            },
        },
    );

    if (!previewOnly) {
        const fileName = safeFileName(`clinic-certificate-${e.employee_number}-${new Date().toISOString().slice(0, 10)}.pdf`);
        await prisma.$executeRaw`
            INSERT INTO employee_medical_certificates
                (employee_id, file_name, mime_type, file_size, file_data, uploaded_by, source)
            VALUES
                (${id}, ${fileName}, ${"application/pdf"}, ${pdf.length}, ${pdf}, ${Number(session.userId)}, ${"clinic"})
        `;
        await logAccess(actorOf(session), "employee_health_record", id, "create", "clinic medical certificate issued");
    }

    return NextResponse.json({
        ok: true,
        saved: !previewOnly,
        certificate: { name: fullName, ageSex, category, issued, diagnosis, purpose, remarks, specialty },
    });
}

async function issueClinicCertificate(req: Request, id: number, session: Session) {
    try {
        return await issueClinicCertificateInner(req, id, session);
    } catch (err) {
        console.error("[employee-medical-certificate] clinic issue failed:", err);
        return text("Server error while issuing the certificate. Check the server log.", 500);
    }
}

// POST: nurse mag-upload; doctor mag-issue (?clinic=1).
export async function POST(req: Request, { params }: Params) {
    const session = await getSession();
    if (!session) return text("Forbidden", 403);

    const id = Number((await params).employeeId);
    if (!id) return text("Bad request", 400);

    if (new URL(req.url).searchParams.get("clinic") === "1") {
        if (session.role !== "doctor") return text("Forbidden", 403);
        return issueClinicCertificate(req, id, session);
    }
    if (session.role !== "nurse") return text("Forbidden", 403);

    const declared = Number(req.headers.get("content-length") ?? 0);
    if (declared > MAX_BYTES + 64 * 1024) return text("File is too large (max 5 MB).", 413);

    let form: FormData;
    try {
        form = await req.formData();
    } catch {
        return text("Could not read the upload.", 400);
    }

    const file = form.get("file");
    if (!(file instanceof File)) return text("No file selected.", 400);
    if (file.size === 0) return text("The file is empty.", 400);
    if (file.size > MAX_BYTES) return text("File is too large (max 5 MB).", 413);

    const buf = Buffer.from(await file.arrayBuffer());
    const kind = ALLOWED.find((k) => k.mime === file.type && k.check(buf));
    if (!kind) return text("Only PDF, JPG, or PNG files are accepted.", 415);

    const emp = await prisma.$queryRaw<{ employee_id: number }[]>`
        SELECT employee_id FROM employees WHERE employee_id = ${id} AND archived_at IS NULL
    `;
    if (!emp[0]) return text("Not found", 404);

    const fileName = safeFileName(file.name);
    await prisma.$executeRaw`
        INSERT INTO employee_medical_certificates
            (employee_id, file_name, mime_type, file_size, file_data, uploaded_by)
        VALUES
            (${id}, ${fileName}, ${kind.mime}, ${buf.length}, ${buf}, ${Number(session.userId)})
    `;

    await logAccess(actorOf(session), "employee_health_record", id, "create", "medical certificate upload");
    return NextResponse.json({ ok: true });
}

// GET ?id=<certificate id>&inline=1: nurse at doctor. Doctor: view lang sa upload ng nurse; clinic certificate may download pagkatapos ng 1 araw.
export async function GET(req: Request, { params }: Params) {
    const session = await getSession();
    if (!session || !canUploadCertificates(session.role)) return text("Forbidden", 403);

    const id = Number((await params).employeeId);
    if (!id) return text("Bad request", 400);
    const url = new URL(req.url);
    const inline = url.searchParams.get("inline") === "1";
    const certId = Number(url.searchParams.get("id")) || 0;

    const rows = certId
        ? await prisma.$queryRaw<{ file_name: string; mime_type: string; file_data: Buffer; source: string; created_at: Date }[]>`
            SELECT file_name, mime_type, file_data, source, created_at
            FROM employee_medical_certificates
            WHERE employee_id = ${id} AND id = ${certId}
            LIMIT 1
        `
        : await prisma.$queryRaw<{ file_name: string; mime_type: string; file_data: Buffer; source: string; created_at: Date }[]>`
            SELECT file_name, mime_type, file_data, source, created_at
            FROM employee_medical_certificates
            WHERE employee_id = ${id} AND archived_at IS NULL
            ORDER BY created_at DESC, id DESC
            LIMIT 1
        `;
    const cert = rows[0];
    if (!cert) return text("No medical certificate found.", 404);
    if (!inline && session.role === "doctor" && cert.source !== "clinic") return text("Forbidden", 403);
    // Clinic certificate: hindi pa ma-release hangga't hindi lumipas ang 1 araw mula sa issue
    if (cert.source === "clinic" && Date.now() < new Date(cert.created_at).getTime() + 1 * 24 * 60 * 60 * 1000) {
        return text("This certificate is not yet available for release.", 403);
    }

    await logAccess(actorOf(session), "employee_health_record", id, "view", "medical certificate download");

    return new NextResponse(new Uint8Array(cert.file_data), {
        headers: {
            "Content-Type": cert.mime_type,
            "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${safeFileName(cert.file_name)}"`,
            "Cache-Control": "no-store",
        },
    });
}

// DELETE ?id=<certificate id>: nurse lang; permanenteng burahin ang maling upload (hal. maling pangalan sa file).
export async function DELETE(req: Request, { params }: Params) {
    const session = await getSession();
    if (!session || session.role !== "nurse") return text("Forbidden", 403);

    const id = Number((await params).employeeId);
    const certId = Number(new URL(req.url).searchParams.get("id")) || 0;
    if (!id || !certId) return text("Bad request", 400);

    const deleted = await prisma.$executeRaw`
        DELETE FROM employee_medical_certificates
        WHERE employee_id = ${id} AND id = ${certId} AND source <> 'clinic'
    `;
    if (!deleted) return text("Not found", 404);

    await logAccess(actorOf(session), "employee_health_record", id, "delete", "medical certificate deleted");
    return NextResponse.json({ ok: true });
}

// PATCH ?id=<certificate id> body {"archived": true|false}: nurse lang (i-archive o i-restore ang upload).
export async function PATCH(req: Request, { params }: Params) {
    const session = await getSession();
    if (!session || session.role !== "nurse") return text("Forbidden", 403);

    const id = Number((await params).employeeId);
    const certId = Number(new URL(req.url).searchParams.get("id")) || 0;
    if (!id || !certId) return text("Bad request", 400);

    let archived: unknown;
    try {
        archived = (await req.json())?.archived;
    } catch {
        return text("Bad request", 400);
    }
    if (typeof archived !== "boolean") return text("Bad request", 400);

    const updated = await prisma.$executeRaw`
        UPDATE employee_medical_certificates
        SET archived_at = ${archived ? new Date() : null}
        WHERE employee_id = ${id} AND id = ${certId}
    `;
    if (!updated) return text("Not found", 404);

    await logAccess(
        actorOf(session),
        "employee_health_record",
        id,
        "update",
        archived ? "medical certificate archived" : "medical certificate restored",
    );
    return NextResponse.json({ ok: true });
}