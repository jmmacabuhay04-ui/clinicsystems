import { redirect } from "next/navigation";
import { CalendarDays, FileSpreadsheet, FileText } from "lucide-react";
import RowActionMenu from "@/components/shared/row-action-menu";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { clinicReleaseAt, isReleaseLocked } from "@/features/medical-certificates/release-hold";

type IssuedRow = {
    kind: "student" | "employee";
    id: number;
    owner_id: number;
    number: string;
    first_name: string;
    last_name: string;
    created_at: Date;
};

const card = "rounded-xl border-2 border-[#cfe5d9] bg-white shadow-md shadow-[#15664f]/10";

const fmt = (d: Date) =>
    new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", year: "numeric" }).format(d);

export default async function IssuedCertificatesPage() {
    const session = await getSession();
    if (!session) redirect("/login");
    if (session.role !== "doctor") redirect("/dashboard");

    const doctorId = Number(session.userId);
    let rows: IssuedRow[] = [];
    try {
        rows = await prisma.$queryRaw<IssuedRow[]>`
            SELECT 'student' AS kind, c.id, s.student_id AS owner_id, s.student_number AS number, s.first_name, s.last_name, c.created_at
            FROM student_medical_certificates c
            JOIN students s ON s.student_id = c.student_id
            WHERE c.source = 'clinic'
              AND c.archived_at IS NULL
              AND s.archived_at IS NULL
              AND c.uploaded_by = ${doctorId}
            UNION ALL
            SELECT 'employee' AS kind, c.id, e.employee_id AS owner_id, e.employee_number AS number, e.first_name, e.last_name, c.created_at
            FROM employee_medical_certificates c
            JOIN employees e ON e.employee_id = c.employee_id
            WHERE c.source = 'clinic'
              AND c.archived_at IS NULL
              AND e.archived_at IS NULL
              AND c.uploaded_by = ${doctorId}
            ORDER BY created_at DESC
            LIMIT 200
        `;
    } catch (err) {
        console.error("[issued-certificates] query failed:", err);
        rows = [];
    }

    return (
        <main className="min-w-0 space-y-6 p-4 pb-8 md:p-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-0">
                    <h1 className="text-2xl font-bold text-[#10523f] md:text-3xl">Issued Medical Certificates</h1>
                    <p className="text-sm text-gray-600">Clinic certificates you have issued, for students and employees.</p>
                </div>
                {rows.length > 0 && (
                    <a
                        href="/api/issued-certificates/export"
                        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-[#15664f] bg-white px-4 text-sm font-semibold text-[#15664f] shadow-sm transition-colors hover:bg-[#f6faf8]"
                    >
                        <FileSpreadsheet className="h-4 w-4" />
                        Download Excel
                    </a>
                )}
            </div>

            <section className={`${card} overflow-hidden`}>
                {rows.length === 0 ? (
                    <p className="p-6 text-center text-sm text-gray-600">No clinic certificates issued yet.</p>
                ) : (
                    <ul className="divide-y divide-gray-100">
                        {rows.map((r) => {
                            const fileBase =
                                r.kind === "student"
                                    ? `/api/medical-certificate/${r.owner_id}?id=${r.id}`
                                    : `/api/employee-medical-certificate/${r.owner_id}?id=${r.id}`;
                            const issued = new Date(r.created_at);
                            const releaseAt = clinicReleaseAt(issued);
                            const locked = isReleaseLocked(releaseAt);
                            return (
                                <li key={`${r.kind}-${r.id}`}>
                                    <div className="flex items-center gap-4 px-5 py-4">
                                        <FileText className="h-5 w-5 shrink-0 text-[#15664f]" />
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate font-semibold text-gray-900">
                                                {r.last_name}, {r.first_name}
                                            </span>
                                            <span className="block truncate text-sm text-gray-600">
                                                {r.kind === "student" ? "Student" : "Employee"} · {r.number}
                                            </span>
                                        </span>
                                        <span className="hidden shrink-0 flex-col items-end gap-0.5 text-sm text-gray-600 sm:flex">
                                            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                                                <CalendarDays className="h-4 w-4" />
                                                Issued {fmt(issued)}
                                            </span>
                                            <span className={`whitespace-nowrap text-xs font-semibold ${locked ? "text-amber-700" : "text-[#15664f]"}`}>
                                                {locked ? `Available ${fmt(releaseAt)}` : "Available"}
                                            </span>
                                        </span>
                                        <span className="shrink-0">
                                            <RowActionMenu
                                                label={`Actions for ${r.last_name}, ${r.first_name}`}
                                                actions={[
                                                    {
                                                        label: "View",
                                                        href: `${fileBase}&inline=1`,
                                                        title: "View certificate?",
                                                        message: "Open the PDF of this clinic certificate.",
                                                        confirmLabel: "View",
                                                        icon: "view",
                                                    },
                                                    {
                                                        label: "Download",
                                                        href: fileBase,
                                                        title: "Download certificate?",
                                                        message: "Download the PDF of this clinic certificate.",
                                                        confirmLabel: "Download",
                                                    },
                                                ]}
                                            />
                                        </span>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </section>
        </main>
    );
}