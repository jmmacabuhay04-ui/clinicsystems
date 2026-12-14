import Link from "next/link";
import { redirect } from "next/navigation";
import {
    Archive,
    Briefcase,
    ClipboardList,
    DoorOpen,
    FileText,
    GraduationCap,
    Layers,
    Lock,
    RotateCcw,
    Search,
    ShieldCheck,
    Stethoscope,
    Trash2,
    UserCog,
    X,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { InactiveBadge } from "@/components/shared/list-ui";
import { getSession } from "@/lib/auth/session";
import { canManageDental, canManageRecords, canManageReferrals, canManageStaff, canManageStudents, canManageVisitors } from "@/lib/permissions";

import ConfirmButton from "@/components/shared/confirm-button";
import TabSelect from "@/components/shared/tab-select";
import FlashMessage from "@/components/shared/flash-message";
import { deleteRecord, restoreRecord } from "@/features/student-health-records/record-actions";
import { deleteStudent, restoreStudent } from "@/features/students/actions";
import { deleteCase, restoreCase } from "@/features/case-reports/case-actions";
import { deleteDental, restoreDental } from "@/features/dental-records/actions";
import { deleteSlip, restoreSlip } from "@/features/referral-slips/actions";
import { deleteVisitor, restoreVisitor } from "@/features/visitor-logs/actions";
import {
    deleteMedicalCertificate,
    restoreMedicalCertificate,
    deleteEmployeeMedicalCertificate,
    restoreEmployeeMedicalCertificate,
} from "@/features/medical-certificates/actions";
import { deleteStaff, restoreStaff } from "@/features/clinic-staff/actions";
import {
    restoreStudentForm,
    restoreEmployeeForm,
    restoreDentalForm,
    restoreDeclarationForm,
    deleteStudentForm,
    deleteEmployeeForm,
    deleteDentalForm,
    deleteDeclarationForm,
} from "@/features/health-forms/archive-actions";
import { deleteEmployee, restoreEmployee } from "@/features/employee-health-records/employee-actions";
import {
    deleteEmployeeRecord,
    restoreEmployeeRecord,
} from "@/features/employee-health-records/record-actions";
import {
    canDeleteYet,
    formatDeletableOn,
    retentionText,
    RETENTION_YEARS,
    type RecordKind,
} from "@/lib/retention";
import SearchInput from "@/components/shared/search-input";

type ArchivedStudent = {
    student_id: number;
    student_number: string;
    last_name: string;
    first_name: string;
    grade_level: string | null;
    program: string | null;
    archived_at: Date;
    visit_count: bigint;
};

type ArchivedEmployee = {
    employee_id: number;
    employee_number: string;
    last_name: string;
    first_name: string;
    department: string | null;
    position: string | null;
    archived_at: Date;
    visit_count: bigint;
};

type ArchivedRecord = {
    record_id: number;
    student_number: string;
    last_name: string;
    first_name: string;
    visit_date: Date;
    complaint: string;
    archived_at: Date;
};

type ArchivedEmployeeRecord = {
    record_id: number;
    employee_number: string;
    last_name: string;
    first_name: string;
    visit_date: Date;
    complaint: string;
    archived_at: Date;
};

type ArchivedCase = {
    case_id: number;
    case_number: string;
    id_number: string | null;
    last_name: string | null;
    first_name: string | null;
    complaint: string;
    report_date: Date;
    status: string;
    archived_at: Date;
};

type ArchivedDental = {
    dental_id: number;
    student_number: string;
    last_name: string;
    first_name: string;
    procedure_name: string;
    tooth: string | null;
    visit_date: Date;
    archived_at: Date;
};

type ArchivedSlip = {
    slip_id: number;
    slip_type: string;
    student_number: string;
    last_name: string;
    first_name: string;
    section: string | null;
    teacher_name: string | null;
    subject: string | null;
    reason: string;
    slip_date: Date;
    status: string;
    archived_at: Date;
};

type ArchivedCertificate = {
    id: number;
    file_name: string;
    created_at: Date;
    archived_at: Date;
    student_number: string;
    last_name: string;
    first_name: string;
};

type ArchivedEmployeeCertificate = {
    id: number;
    source: string;
    file_name: string;
    created_at: Date;
    archived_at: Date;
    employee_number: string;
    last_name: string;
    first_name: string;
};

type ArchivedVisitor = {
    visitor_id: number;
    visitor_name: string;
    relation: string | null;
    purpose: string;
    visit_date: Date;
    time_in: string;
    time_out: string | null;
    archived_at: Date;
};

type ArchivedStaff = {
    staff_id: number;
    full_name: string;
    position: string;
    email: string | null;
    license_no: string | null;
    archived_at: Date;
};

type Props = {
    searchParams: Promise<{ q?: string; notice?: string; until?: string; type?: string }>;
};

const BASE = "/dashboard/archive-records";

const card = "rounded-xl border-2 border-[#cfe5d9] bg-white shadow-md shadow-[#15664f]/10";

type IconType = React.ComponentType<{ className?: string }>;

function ToothIcon({ className }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
            aria-hidden="true"
        >
            <path d="M7 3c-2.2 0-4 1.8-4 4.2 0 2 .8 3.3 1.5 4.6.6 1.2.9 2.6 1.1 4.2.3 2.4.8 5 2.4 5 1.3 0 1.6-1.8 2-3.6.3-1.4.8-2.4 2-2.4s1.7 1 2 2.4c.4 1.8.7 3.6 2 3.6 1.6 0 2.1-2.6 2.4-5 .2-1.6.5-3 1.1-4.2.7-1.3 1.5-2.6 1.5-4.6C21 4.8 19.2 3 17 3c-1.9 0-2.9 1-5 1S8.9 3 7 3z" />
        </svg>
    );
}

function formatDate(date: Date | null) {
    if (!date) return "—";
    return new Date(date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "Asia/Manila",
    });
}

/**
 * Health records are kept for the full retention period. Until then the
 * Delete button is replaced by the date it becomes available.
 */
function RetentionGate({
    archivedAt,
    kind = "visit",
    children,
}: {
    archivedAt: Date;
    kind?: RecordKind;
    children: React.ReactNode;
}) {
    if (canDeleteYet(archivedAt, kind)) return <>{children}</>;

    return (
        <span
            title={retentionText(kind)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-gray-100 px-3 text-sm font-medium text-gray-600 sm:whitespace-nowrap"
        >
            <Lock className="h-3.5 w-3.5 shrink-0" />
            Deletable on {formatDeletableOn(archivedAt, kind)}
        </span>
    );
}

/* ------------------------------------------------------------------ */
/* Reusable pieces (para hindi na paulit-ulit ang table sa bawat seksyon) */
/* ------------------------------------------------------------------ */

type FormAction = React.ComponentProps<"form">["action"];

const RESTORE_CLASS =
    "inline-flex h-8 items-center gap-1.5 rounded-md bg-[#15664f] px-3 text-sm font-semibold text-white hover:bg-[#10523f]";
const DELETE_CLASS =
    "inline-flex h-8 items-center gap-1.5 rounded-md border border-red-300 bg-white px-3 text-sm font-semibold text-red-600 hover:bg-red-50";

function RestoreForm({
    action,
    name,
    value,
    title,
    message,
}: {
    action: FormAction;
    name: string;
    value: number;
    title: string;
    message: string;
}) {
    return (
        <form action={action}>
            <input type="hidden" name={name} value={value} />
            <ConfirmButton
                title={title}
                confirmLabel="Restore"
                message={message}
                className={RESTORE_CLASS}
            >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore
            </ConfirmButton>
        </form>
    );
}

function DeleteForm({
    action,
    name,
    value,
    title,
    message,
    archivedAt,
    kind,
}: {
    action: FormAction;
    name: string;
    value: number;
    title: string;
    message: string;
    archivedAt: Date;
    kind?: RecordKind;
}) {
    return (
        <RetentionGate archivedAt={archivedAt} kind={kind}>
            <form action={action}>
                <input type="hidden" name={name} value={value} />
                <ConfirmButton
                    title={title}
                    confirmLabel="Delete permanently"
                    danger
                    message={message}
                    className={DELETE_CLASS}
                >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                </ConfirmButton>
            </form>
        </RetentionGate>
    );
}

type Column = {
    label: string;
    /** (hindi na ginagamit sa table-fixed; iniwan para sa mga column definition) */
    nowrap?: boolean;
    /** Tailwind classes para sa cell (kulay, bigat ng font, nowrap) */
    td?: string;
};

type ArchivedHealthForm = {
    form_id: number;
    id_number: string;
    last_name: string;
    first_name: string;
    archived_at: Date;
};

type Item = {
    key: string | number;
    /** Pangunahing linya sa mobile card */
    title: string;
    /** Maliit na linya sa ilalim ng title (hal. ID number) */
    sub?: string;
    /** Mga detalye sa mobile card */
    fields: { label: string; value: React.ReactNode }[];
    /** Laman ng desktop row, kapareho ng pagkakasunod ng columns */
    cells: React.ReactNode[];
    actions?: React.ReactNode;
};

function ArchiveSection({
    title,
    icon: Icon,
    empty,
    columns,
    items,
    showActions,
}: {
    title: string;
    icon: IconType;
    empty: string;
    columns: Column[];
    items: Item[];
    showActions: boolean;
}) {
    return (
        <section className={`${card} min-w-0 overflow-hidden`}>
            <div className="flex items-center justify-between gap-3 p-4 md:px-6">
                <div className="flex min-w-0 items-center gap-3">
                    <h2 className="text-base font-semibold text-gray-900 md:text-lg">{title}</h2>
                </div>
                <span className="shrink-0 rounded-full bg-[#eef6f2] px-3 py-1 text-sm font-semibold text-[#15664f]">
                    {items.length} item{items.length === 1 ? "" : "s"}
                </span>
            </div>

            {items.length === 0 ? (
                <div className="flex flex-col items-center border-t border-gray-100 p-8 text-center">
                    <Archive className="h-10 w-10 text-[#15664f]/30" />
                    <p className="mt-2 text-sm text-gray-600">{empty}</p>
                </div>
            ) : (
                <>
                    {/* MOBILE / TABLET: card list (walang horizontal scroll) */}
                    <ul className="space-y-2 border-t border-gray-100 p-3 xl:hidden">
                        {items.map((item) => (
                            <li key={item.key} className="rounded-lg border border-gray-200 p-3">
                                <p className="break-words text-sm font-semibold text-gray-900">{item.title}</p>
                                {item.sub && <p className="break-words text-sm text-gray-600">{item.sub}</p>}
                                <dl className="mt-2 space-y-1">
                                    {item.fields.map((f) => (
                                        <div key={f.label} className="flex gap-2 text-sm">
                                            <dt className="w-24 shrink-0 text-gray-600">{f.label}</dt>
                                            <dd className="min-w-0 flex-1 break-words text-gray-900">{f.value}</dd>
                                        </div>
                                    ))}
                                </dl>
                                {item.actions && (
                                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
                                        {item.actions}
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>

                    {/* DESKTOP (xl pataas): table, walang scroll */}
                    <div className="hidden border-t border-gray-100 xl:block">
                        {/* table-fixed: pantay ang lapad ng bawat column, walang horizontal scroll;
                            bumababa sa susunod na linya ang mahabang text */}
                        <table className="w-full table-fixed text-left text-sm">
                            <thead className="bg-[#f6faf8] text-sm uppercase tracking-wide text-gray-600">
                                <tr>
                                    {columns.map((c) => (
                                        <th
                                            key={c.label}
                                            className="break-words px-4 py-3 font-semibold"
                                        >
                                            {c.label}
                                        </th>
                                    ))}
                                    {showActions && <th className="w-[22rem] px-4 py-3 font-semibold">Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item) => (
                                    <tr key={item.key} className="border-t border-gray-100 hover:bg-[#f6faf8]">
                                        {item.cells.map((cell, i) => (
                                            <td key={i} className={`px-4 py-3 align-middle [overflow-wrap:anywhere] ${(columns[i]?.td ?? "").replace("whitespace-nowrap", "")}`}>
                                                {cell}
                                            </td>
                                        ))}
                                        {showActions && (
                                            <td className="whitespace-nowrap px-4 py-3">
                                                {/* Restore at Delete / Deletable on: magkatabi, hindi bumababa */}
                                                <div className="flex items-center gap-2">{item.actions}</div>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </section>
    );
}

export default async function ArchiveRecordsPage({ searchParams }: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const { q = "", notice, type = "all" } = await searchParams;
    const like = `%${q}%`;
    const canEditStaff = canManageStaff(session.role);
    // Bawat seksyon ay may sariling pahintulot (kapareho ng server action nito),
    // para walang Restore/Delete button na lumalabas pero hindi gumagana.
    const canEditRecords = canManageRecords(session.role); // visits, health reports
    const canEditEmployees = canManageStudents(session.role); // students at employees: nurse lang
    const canEditDental = canManageDental(session.role); // nurse, dentist
    const canEditSlips = canManageReferrals(session.role); // nurse, doctor, dentist
    const canEditVisitors = canManageVisitors(session.role); // nurse, doctor, dentist
    const canEditCerts = session.role === "nurse"; // medical certificate: nurse lang

    const [students, employees, records, employeeRecords, cases, dental, slips, visitors, staff, certificates] =
        await Promise.all([
            prisma.$queryRaw<ArchivedStudent[]>`
      SELECT s.student_id, s.student_number, s.last_name, s.first_name,
             s.grade_level, s.program, s.archived_at,
             (SELECT COUNT(*) FROM health_records h WHERE h.student_id = s.student_id) AS visit_count
      FROM students s
      WHERE s.archived_at IS NOT NULL
        AND (${q}::text = '' OR s.student_number ILIKE ${like}
             OR s.last_name ILIKE ${like} OR s.first_name ILIKE ${like})
      ORDER BY s.archived_at DESC
    `,
            prisma.$queryRaw<ArchivedEmployee[]>`
      SELECT e.employee_id, e.employee_number, e.last_name, e.first_name,
             e.department, e.position, e.archived_at,
             (SELECT COUNT(*) FROM employee_health_records h
              WHERE h.employee_id = e.employee_id) AS visit_count
      FROM employees e
      WHERE e.archived_at IS NOT NULL
        AND (${q}::text = '' OR e.employee_number ILIKE ${like}
             OR e.last_name ILIKE ${like} OR e.first_name ILIKE ${like})
      ORDER BY e.archived_at DESC
    `,
            prisma.$queryRaw<ArchivedRecord[]>`
      SELECT r.record_id, s.student_number, s.last_name, s.first_name,
             r.visit_date, r.complaint, r.archived_at
      FROM health_records r
      JOIN students s ON s.student_id = r.student_id
      WHERE r.archived_at IS NOT NULL
      AND s.archived_at IS NULL
        AND (${q}::text = '' OR s.student_number ILIKE ${like}
             OR s.last_name ILIKE ${like} OR s.first_name ILIKE ${like})
      ORDER BY r.archived_at DESC
    `,
            prisma.$queryRaw<ArchivedEmployeeRecord[]>`
      SELECT r.record_id, e.employee_number, e.last_name, e.first_name,
             r.visit_date, r.complaint, r.archived_at
      FROM employee_health_records r
      JOIN employees e ON e.employee_id = r.employee_id
      WHERE r.archived_at IS NOT NULL
      AND e.archived_at IS NULL
        AND (${q}::text = '' OR e.employee_number ILIKE ${like}
             OR e.last_name ILIKE ${like} OR e.first_name ILIKE ${like})
      ORDER BY r.archived_at DESC
    `,
            // LEFT JOIN on both sides: a case report belongs to a student OR an
            // employee. The old INNER JOIN on students made every archived
            // employee case report invisible here, with no way to restore it.
            prisma.$queryRaw<ArchivedCase[]>`
      SELECT c.case_id, c.case_number,
             COALESCE(s.student_number, e.employee_number) AS id_number,
             COALESCE(s.last_name, e.last_name)            AS last_name,
             COALESCE(s.first_name, e.first_name)          AS first_name,
             c.complaint, c.report_date, c.status, c.archived_at
      FROM health_case_reports c
      LEFT JOIN students  s ON s.student_id  = c.student_id
      LEFT JOIN employees e ON e.employee_id = c.employee_id
      WHERE c.archived_at IS NOT NULL
      AND (s.student_id IS NULL OR s.archived_at IS NULL)
      AND (e.employee_id IS NULL OR e.archived_at IS NULL)
        AND (${q}::text = ''
             OR COALESCE(s.student_number, e.employee_number) ILIKE ${like}
             OR COALESCE(s.last_name, e.last_name) ILIKE ${like}
             OR COALESCE(s.first_name, e.first_name) ILIKE ${like}
             OR c.case_number ILIKE ${like})
      ORDER BY c.archived_at DESC
    `,
            prisma.$queryRaw<ArchivedDental[]>`
      SELECT d.dental_id,
             COALESCE(s.student_number, e.employee_number) AS student_number,
             COALESCE(s.last_name, e.last_name) AS last_name,
             COALESCE(s.first_name, e.first_name) AS first_name,
             d.procedure_name, d.tooth, d.visit_date, d.archived_at
      FROM dental_records d
      LEFT JOIN students s ON s.student_id = d.student_id
      LEFT JOIN employees e ON e.employee_id = d.employee_id
      WHERE d.archived_at IS NOT NULL
      AND (s.student_id IS NULL OR s.archived_at IS NULL)
      AND (e.employee_id IS NULL OR e.archived_at IS NULL)
        AND (${q}::text = ''
             OR COALESCE(s.student_number, e.employee_number) ILIKE ${like}
             OR COALESCE(s.last_name, e.last_name) ILIKE ${like}
             OR COALESCE(s.first_name, e.first_name) ILIKE ${like})
      ORDER BY d.archived_at DESC
    `,
            prisma.$queryRaw<ArchivedSlip[]>`
      SELECT f.slip_id, f.slip_type, s.student_number, s.last_name, s.first_name,
             f.section, f.teacher_name, f.subject, f.reason, f.slip_date,
             f.status, f.archived_at
      FROM referral_slips f
      JOIN students s ON s.student_id = f.student_id
      WHERE f.archived_at IS NOT NULL
      AND s.archived_at IS NULL
        AND (${q}::text = '' OR s.student_number ILIKE ${like}
             OR s.last_name ILIKE ${like} OR s.first_name ILIKE ${like})
      ORDER BY f.archived_at DESC
    `,
            prisma.$queryRaw<ArchivedVisitor[]>`
      SELECT visitor_id, visitor_name, relation, purpose, visit_date, time_in, time_out, archived_at
      FROM visitor_logs
      WHERE archived_at IS NOT NULL
        AND (${q}::text = '' OR visitor_name ILIKE ${like} OR COALESCE(relation, '') ILIKE ${like})
      ORDER BY archived_at DESC
    `,
            prisma.$queryRaw<ArchivedStaff[]>`
      SELECT staff_id, full_name, position, email, license_no, archived_at
      FROM clinic_staff
      WHERE archived_at IS NOT NULL
        AND (${q}::text = '' OR full_name ILIKE ${like}
             OR position ILIKE ${like} OR COALESCE(email, '') ILIKE ${like})
      ORDER BY archived_at DESC
    `,
            prisma.$queryRaw<ArchivedCertificate[]>`
      SELECT c.id, c.file_name, c.created_at, c.archived_at,
             s.student_number, s.last_name, s.first_name
      FROM student_medical_certificates c
      JOIN students s ON s.student_id = c.student_id
      WHERE c.archived_at IS NOT NULL
      AND s.archived_at IS NULL
        AND (${q}::text = '' OR s.last_name ILIKE ${like} OR s.first_name ILIKE ${like}
             OR s.student_number ILIKE ${like} OR c.file_name ILIKE ${like})
      ORDER BY c.archived_at DESC
    `,
        ]);

    // Employee certificates: nurse = uploads lang; doctor = clinic-issued lang; iba = lahat (gaya ng student)
    const employeeCertsAll = await prisma.$queryRaw<ArchivedEmployeeCertificate[]>`
      SELECT c.id, c.source, c.file_name, c.created_at, c.archived_at,
             e.employee_number, e.last_name, e.first_name
      FROM employee_medical_certificates c
      JOIN employees e ON e.employee_id = c.employee_id
      WHERE c.archived_at IS NOT NULL
      AND e.archived_at IS NULL
        AND (${q}::text = '' OR e.last_name ILIKE ${like} OR e.first_name ILIKE ${like}
             OR e.employee_number ILIKE ${like} OR c.file_name ILIKE ${like})
      ORDER BY c.archived_at DESC
    `;
    const employeeCerts = employeeCertsAll.filter((c) =>
        session.role === "nurse" ? c.source !== "clinic" : session.role === "doctor" ? c.source === "clinic" : true,
    );

    const total =
        students.length +
        employees.length +
        records.length +
        employeeRecords.length +
        cases.length +
        dental.length +
        slips.length +
        visitors.length +
        staff.length +
        certificates.length +
        employeeCerts.length;

    /* ---------------- Students ---------------- */
    const studentItems: Item[] = students.map((s) => {
        const name = `${s.last_name}, ${s.first_name}`;
        return {
            key: s.student_id,
            title: name,
            sub: s.student_number,
            fields: [
                { label: "Grade/Level", value: s.grade_level ?? "—" },
                { label: "Program", value: s.program ?? "—" },
                { label: "Status", value: <InactiveBadge /> },
                { label: "Archived On", value: formatDate(s.archived_at) },
            ],
            cells: [
                s.student_number,
                name,
                s.grade_level ?? "—",
                s.program ?? "—",
                <InactiveBadge key="status" />,
                formatDate(s.archived_at),
            ],
            actions: canEditEmployees ? (
                <>
                    <RestoreForm
                        action={restoreStudent}
                        name="studentId"
                        value={s.student_id}
                        title="Restore student"
                        message={`Restore ${s.last_name}, ${s.first_name} (${s.student_number}) to the Students list?`}
                    />
                    <DeleteForm
                        action={deleteStudent}
                        name="studentId"
                        value={s.student_id}
                        kind="student"
                        archivedAt={s.archived_at}
                        title="Delete student"
                        message={`Permanently delete ${s.last_name}, ${s.first_name} (${s.student_number})? This also deletes ${Number(s.visit_count)} health record(s) and their student portal account. This cannot be undone.`}
                    />
                </>
            ) : undefined,
        };
    });

    /* ---------------- Employees ---------------- */
    const employeeItems: Item[] = employees.map((e) => {
        const name = `${e.last_name}, ${e.first_name}`;
        return {
            key: e.employee_id,
            title: name,
            sub: e.employee_number,
            fields: [
                { label: "Department", value: e.department ?? "—" },
                { label: "Position", value: e.position ?? "—" },
                { label: "Status", value: <InactiveBadge /> },
                { label: "Archived On", value: formatDate(e.archived_at) },
            ],
            cells: [
                e.employee_number,
                name,
                e.department ?? "—",
                e.position ?? "—",
                <InactiveBadge key="status" />,
                formatDate(e.archived_at),
            ],
            actions: canEditEmployees ? (
                <>
                    <RestoreForm
                        action={restoreEmployee}
                        name="employeeId"
                        value={e.employee_id}
                        title="Restore employee"
                        message={`Restore ${e.last_name}, ${e.first_name} (${e.employee_number}) to the Employees list?`}
                    />
                    <DeleteForm
                        action={deleteEmployee}
                        name="employeeId"
                        value={e.employee_id}
                        kind="employee"
                        archivedAt={e.archived_at}
                        title="Delete employee"
                        message={`Permanently delete ${e.last_name}, ${e.first_name} (${e.employee_number})? This also deletes ${Number(e.visit_count)} health record(s) and their employee portal account. This cannot be undone.`}
                    />
                </>
            ) : undefined,
        };
    });

    /* ---------------- Case reports ---------------- */
    const caseItems: Item[] = cases.map((c) => {
        const name = [c.last_name, c.first_name].filter(Boolean).join(", ") || "Unknown";
        return {
            key: c.case_id,
            title: name,
            sub: `${c.case_number}${c.id_number ? ` · ${c.id_number}` : ""}`,
            fields: [
                { label: "Complaint", value: c.complaint },
                { label: "Date", value: formatDate(c.report_date) },
                { label: "Archived On", value: formatDate(c.archived_at) },
            ],
            // ID Number, Name, Complaint, Date (+ Actions)
            cells: [
                c.id_number ?? "—",
                name,
                <>
                    {c.complaint}
                    <span className="block text-sm text-gray-600">Case {c.case_number}</span>
                </>,
                formatDate(c.report_date),
            ],
            actions: canEditRecords ? (
                <>
                    <RestoreForm
                        action={restoreCase}
                        name="caseId"
                        value={c.case_id}
                        title="Restore case report"
                        message={`Restore case ${c.case_number} (${c.complaint})?`}
                    />
                    <DeleteForm
                        action={deleteCase}
                        kind="case_report"
                        name="caseId"
                        value={c.case_id}
                        archivedAt={c.archived_at}
                        title="Delete case report"
                        message={`Permanently delete case ${c.case_number} (${c.complaint})? This cannot be undone.`}
                    />
                </>
            ) : undefined,
        };
    });

    /* ---------------- Visit records: students ---------------- */
    const recordItems: Item[] = records.map((r) => {
        const name = `${r.last_name}, ${r.first_name}`;
        return {
            key: r.record_id,
            title: name,
            sub: r.student_number,
            fields: [
                { label: "Complaint", value: r.complaint },
                { label: "Visit Date", value: formatDate(r.visit_date) },
                { label: "Archived On", value: formatDate(r.archived_at) },
            ],
            // ID Number, Name, Complaint, Visit Date (+ Actions)
            cells: [
                r.student_number,
                name,
                r.complaint,
                formatDate(r.visit_date),
            ],
            actions: canEditRecords ? (
                <>
                    <RestoreForm
                        action={restoreRecord}
                        name="recordId"
                        value={r.record_id}
                        title="Restore visit record"
                        message={`Restore this visit? ${r.last_name}, ${r.first_name} · ${formatDate(r.visit_date)} · ${r.complaint}`}
                    />
                    <DeleteForm
                        action={deleteRecord}
                        kind="visit"
                        name="recordId"
                        value={r.record_id}
                        archivedAt={r.archived_at}
                        title="Delete visit record"
                        message={`Permanently delete this visit? ${r.last_name}, ${r.first_name} · ${formatDate(r.visit_date)} · ${r.complaint}. This cannot be undone.`}
                    />
                </>
            ) : undefined,
        };
    });

    /* ---------------- Visit records: employees ---------------- */
    const employeeRecordItems: Item[] = employeeRecords.map((r) => {
        const name = `${r.last_name}, ${r.first_name}`;
        return {
            key: r.record_id,
            title: name,
            sub: r.employee_number,
            fields: [
                { label: "Complaint", value: r.complaint },
                { label: "Visit Date", value: formatDate(r.visit_date) },
                { label: "Archived On", value: formatDate(r.archived_at) },
            ],
            // ID Number, Name, Complaint, Visit Date (+ Actions)
            cells: [
                r.employee_number,
                name,
                r.complaint,
                formatDate(r.visit_date),
            ],
            actions: canEditRecords ? (
                <>
                    <RestoreForm
                        action={restoreEmployeeRecord}
                        name="recordId"
                        value={r.record_id}
                        title="Restore visit record"
                        message={`Restore this visit? ${r.last_name}, ${r.first_name} · ${formatDate(r.visit_date)} · ${r.complaint}`}
                    />
                    <DeleteForm
                        action={deleteEmployeeRecord}
                        kind="employee_visit"
                        name="recordId"
                        value={r.record_id}
                        archivedAt={r.archived_at}
                        title="Delete visit record"
                        message={`Permanently delete this visit? ${r.last_name}, ${r.first_name} · ${formatDate(r.visit_date)} · ${r.complaint}. This cannot be undone.`}
                    />
                </>
            ) : undefined,
        };
    });

    /* ---------------- Dental ---------------- */
    const dentalItems: Item[] = dental.map((d) => {
        const name = `${d.last_name}, ${d.first_name}`;
        return {
            key: d.dental_id,
            title: name,
            sub: d.student_number,
            fields: [
                { label: "Procedure", value: d.procedure_name },
                { label: "Tooth", value: d.tooth ?? "—" },
                { label: "Visit Date", value: formatDate(d.visit_date) },
                { label: "Archived On", value: formatDate(d.archived_at) },
            ],
            // ID Number, Name, Procedure (+ tooth), Visit Date (+ Actions)
            cells: [
                d.student_number,
                name,
                <>
                    {d.procedure_name}
                    {d.tooth && <span className="block text-sm text-gray-600">Tooth {d.tooth}</span>}
                </>,
                formatDate(d.visit_date),
            ],
            actions: canEditDental ? (
                <>
                    <RestoreForm
                        action={restoreDental}
                        name="dentalId"
                        value={d.dental_id}
                        title="Restore dental record"
                        message={`Restore this dental record (${d.procedure_name})?`}
                    />
                    <DeleteForm
                        action={deleteDental}
                        kind="dental"
                        name="dentalId"
                        value={d.dental_id}
                        archivedAt={d.archived_at}
                        title="Delete dental record"
                        message={`Permanently delete this dental record (${d.procedure_name})? This cannot be undone.`}
                    />
                </>
            ) : undefined,
        };
    });

    /* ---------------- Referral slips ---------------- */
    const slipItems: Item[] = slips.map((f) => {
        const name = `${f.last_name}, ${f.first_name}`;
        return {
            key: f.slip_id,
            title: name,
            sub: f.student_number,
            fields: [
                { label: "Teacher", value: f.teacher_name ?? "—" },
                { label: "Reason", value: f.reason },
                { label: "Slip Date", value: formatDate(f.slip_date) },
            ],
            cells: [
                f.student_number,
                name,
                f.teacher_name ?? "—",
                f.reason,
                formatDate(f.slip_date),
            ],
            actions: canEditSlips ? (
                <>
                    <RestoreForm
                        action={restoreSlip}
                        name="slipId"
                        value={f.slip_id}
                        title="Restore referral slip"
                        message={`Restore this referral slip for ${f.last_name}, ${f.first_name} (${f.reason})?`}
                    />
                    <DeleteForm
                        action={deleteSlip}
                        kind="referral_slip"
                        name="slipId"
                        value={f.slip_id}
                        archivedAt={f.archived_at}
                        title="Delete referral slip"
                        message={`Permanently delete this referral slip for ${f.last_name}, ${f.first_name} (${f.reason})? This cannot be undone.`}
                    />
                </>
            ) : undefined,
        };
    });

    /* ---------------- Visitor logs ---------------- */
    const visitorItems: Item[] = visitors.map((v) => {
        const dateLabel = formatDate(v.visit_date);
        return {
            key: v.visitor_id,
            title: v.visitor_name,
            sub: v.relation ?? "Visitor",
            fields: [
                { label: "Purpose", value: v.purpose },
                { label: "Visit Date", value: dateLabel },
                { label: "Time", value: `${v.time_in}${v.time_out ? ` – ${v.time_out}` : ""}` },
            ],
            cells: [
                v.visitor_name,
                v.relation ?? "—",
                v.purpose,
                dateLabel,
                `${v.time_in}${v.time_out ? ` – ${v.time_out}` : ""}`,
            ],
            actions: canEditVisitors ? (
                <>
                    <RestoreForm
                        action={restoreVisitor}
                        name="visitorId"
                        value={v.visitor_id}
                        title="Restore visitor"
                        message={`Restore the visit of ${v.visitor_name}?`}
                    />
                    <DeleteForm
                        action={deleteVisitor}
                        kind="visitor"
                        name="visitorId"
                        value={v.visitor_id}
                        archivedAt={v.archived_at}
                        title="Delete visitor"
                        message={`Permanently delete the visit of ${v.visitor_name}? This cannot be undone.`}
                    />
                </>
            ) : undefined,
        };
    });

    /* ---------------- Medical certificates (nurse lang; retention 5 taon) ---------------- */
    const certificateItems: Item[] = certificates.map((c) => {
        const name = `${c.last_name}, ${c.first_name}`;
        const archivedLabel = formatDate(c.archived_at);
        return {
            key: c.id,
            title: c.file_name,
            sub: c.student_number,
            fields: [
                { label: "Student", value: name },
                { label: "Archived On", value: archivedLabel },
            ],
            cells: [c.student_number, name, c.file_name, archivedLabel],
            actions: canEditCerts ? (
                <>
                    <RestoreForm
                        action={restoreMedicalCertificate}
                        name="certId"
                        value={c.id}
                        title="Restore certificate"
                        message={`Restore ${c.file_name}?`}
                    />
                    <DeleteForm
                        action={deleteMedicalCertificate}
                        kind="certificate"
                        name="certId"
                        value={c.id}
                        archivedAt={c.archived_at}
                        title="Delete certificate"
                        message={`Permanently delete ${c.file_name}? This cannot be undone.`}
                    />
                </>
            ) : undefined,
        };
    });

    const employeeCertificateItems: Item[] = employeeCerts.map((c) => {
        const name = `${c.last_name}, ${c.first_name}`;
        const archivedLabel = formatDate(c.archived_at);
        return {
            key: `emp-${c.id}`,
            title: c.file_name,
            sub: c.employee_number,
            fields: [
                { label: "Employee", value: name },
                { label: "Archived On", value: archivedLabel },
            ],
            cells: [c.employee_number, name, c.file_name, archivedLabel],
            actions: canEditCerts && c.source !== "clinic" ? (
                <>
                    <RestoreForm
                        action={restoreEmployeeMedicalCertificate}
                        name="certId"
                        value={c.id}
                        title="Restore certificate"
                        message={`Restore ${c.file_name}?`}
                    />
                    <DeleteForm
                        action={deleteEmployeeMedicalCertificate}
                        kind="certificate"
                        name="certId"
                        value={c.id}
                        archivedAt={c.archived_at}
                        title="Delete certificate"
                        message={`Permanently delete ${c.file_name}? This cannot be undone.`}
                    />
                </>
            ) : undefined,
        };
    });

    /* ---------------- Health forms (Student, Employee, Dental, Health Declaration) ---------------- */
    const [studentForms, employeeForms, dentalForms, declarationForms] = await Promise.all([
        prisma.$queryRaw<ArchivedHealthForm[]>`
      SELECT f.form_id, s.student_number AS id_number, s.last_name, s.first_name, f.archived_at
      FROM student_health_forms f
      JOIN students s ON s.student_id = f.student_id
      WHERE f.archived_at IS NOT NULL
      AND s.archived_at IS NULL
        AND (${q}::text = '' OR s.student_number ILIKE ${like}
             OR s.last_name ILIKE ${like} OR s.first_name ILIKE ${like})
      ORDER BY f.archived_at DESC
    `,
        prisma.$queryRaw<ArchivedHealthForm[]>`
      SELECT f.form_id, e.employee_number AS id_number, e.last_name, e.first_name, f.archived_at
      FROM employee_health_forms f
      JOIN employees e ON e.employee_id = f.employee_id
      WHERE f.archived_at IS NOT NULL
      AND e.archived_at IS NULL
        AND (${q}::text = '' OR e.employee_number ILIKE ${like}
             OR e.last_name ILIKE ${like} OR e.first_name ILIKE ${like})
      ORDER BY f.archived_at DESC
    `,
        prisma.$queryRaw<ArchivedHealthForm[]>`
      SELECT f.form_id, s.student_number AS id_number, s.last_name, s.first_name, f.archived_at
      FROM dental_health_forms f
      JOIN students s ON s.student_id = f.student_id
      WHERE f.archived_at IS NOT NULL
      AND s.archived_at IS NULL
        AND (${q}::text = '' OR s.student_number ILIKE ${like}
             OR s.last_name ILIKE ${like} OR s.first_name ILIKE ${like})
      ORDER BY f.archived_at DESC
    `,
        prisma.$queryRaw<ArchivedHealthForm[]>`
      SELECT d.declaration_id AS form_id, s.student_number AS id_number, s.last_name, s.first_name, d.archived_at
      FROM health_declarations d
      JOIN students s ON s.student_id = d.student_id
      WHERE d.archived_at IS NOT NULL
      AND s.archived_at IS NULL
        AND (${q}::text = '' OR s.student_number ILIKE ${like}
             OR s.last_name ILIKE ${like} OR s.first_name ILIKE ${like})
      ORDER BY d.archived_at DESC
    `,
    ]);

    const formItems = (
        rows: ArchivedHealthForm[],
        label: string,
        restore: FormAction,
        remove: FormAction,
        kind: RecordKind,
        canEdit: boolean,
    ): Item[] =>
        rows.map((f) => {
            const name = `${f.last_name}, ${f.first_name}`;
            return {
                key: `${label}-${f.form_id}`,
                title: name,
                sub: f.id_number,
                fields: [{ label: "Archived On", value: formatDate(f.archived_at) }],
                cells: [f.id_number, name, formatDate(f.archived_at)],
                actions: canEdit ? (
                    <>
                        <RestoreForm
                            action={restore}
                            name="formId"
                            value={f.form_id}
                            title={`Restore ${label}`}
                            message={`Restore the ${label} of ${name}? It will show again on its form page.`}
                        />
                        <DeleteForm
                            action={remove}
                            kind={kind}
                            name="formId"
                            value={f.form_id}
                            archivedAt={f.archived_at}
                            title={`Delete ${label}`}
                            message={`Permanently delete the ${label} of ${name}? This cannot be undone.`}
                        />
                    </>
                ) : undefined,
            };
        });

    const formColumns: Column[] = [
        { label: "ID Number", nowrap: true, td: "font-medium text-gray-900" },
        { label: "Name", td: "font-semibold text-gray-900" },
        { label: "Archived On", nowrap: true, td: "whitespace-nowrap text-gray-600" },
    ];

    /* ---------------- Clinic staff ---------------- */
    const staffItems: Item[] = staff.map((st) => ({
        key: st.staff_id,
        title: st.full_name,
        sub: st.position,
        fields: [
            { label: "Email", value: st.email ?? "—" },
            { label: "License / PRC", value: st.license_no ?? "—" },
            { label: "Archived On", value: formatDate(st.archived_at) },
        ],
        cells: [
            st.full_name,
            st.position,
            st.email ?? "—",
            st.license_no ?? "—",
            formatDate(st.archived_at),
        ],
        actions: canEditStaff ? (
            <>
                <form action={restoreStaff}>
                    <input type="hidden" name="staffId" value={st.staff_id} />
                    <ConfirmButton
                        title="Restore staff record"
                        confirmLabel="Restore"
                        message={`Restore ${st.full_name} to the Clinic Staff list?`}
                        className={RESTORE_CLASS}
                    >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Restore
                    </ConfirmButton>
                </form>
                <RetentionGate archivedAt={st.archived_at} kind="staff">
                    <form action={deleteStaff}>
                        <input type="hidden" name="staffId" value={st.staff_id} />
                        <ConfirmButton
                            title="Delete staff record"
                            confirmLabel="Delete permanently"
                            danger
                            message={`Permanently delete ${st.full_name} from clinic staff? This cannot be undone.`}
                            className={DELETE_CLASS}
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                        </ConfirmButton>
                    </form>
                </RetentionGate>
            </>
        ) : undefined,
    }));

    const sections = [
        {
            key: "students",
            label: "Students",
            title: "Students",
            icon: GraduationCap as IconType,
            empty: "No archived students.",
            showActions: canEditEmployees,
            items: studentItems,
            columns: [
                { label: "Student Number", nowrap: true, td: "font-medium text-gray-900" },
                { label: "Name", td: "font-semibold text-gray-900" },
                { label: "Grade/Level", nowrap: true, td: "text-gray-600" },
                { label: "Program", td: "text-gray-600" },
                { label: "Status", nowrap: true },
                { label: "Archived On", nowrap: true, td: "whitespace-nowrap text-gray-600" },
            ],
        },
        {
            key: "employees",
            label: "Employees",
            title: "Employees",
            icon: Briefcase as IconType,
            empty: "No archived employees.",
            showActions: canEditEmployees,
            items: employeeItems,
            columns: [
                { label: "Employee Number", nowrap: true, td: "font-medium text-gray-900" },
                { label: "Name", td: "font-semibold text-gray-900" },
                { label: "Department", td: "text-gray-600" },
                { label: "Position", td: "text-gray-600" },
                { label: "Status", nowrap: true },
                { label: "Archived On", nowrap: true, td: "whitespace-nowrap text-gray-600" },
            ],
        },
        {
            key: "student-visits",
            label: "Student Visits",
            title: "Visit Records — Students",
            icon: Stethoscope as IconType,
            empty: "No archived visit records.",
            showActions: canEditRecords,
            items: recordItems,
            columns: [
                { label: "ID Number", td: "font-medium text-gray-900" },
                { label: "Name", td: "font-semibold text-gray-900" },
                { label: "Complaint", td: "text-gray-900" },
                { label: "Visit Date", td: "text-gray-600" },
            ],
        },
        {
            key: "employee-visits",
            label: "Employee Visits",
            title: "Visit Records — Employees",
            icon: Stethoscope as IconType,
            empty: "No archived employee visit records.",
            showActions: canEditRecords,
            items: employeeRecordItems,
            columns: [
                { label: "ID Number", td: "font-medium text-gray-900" },
                { label: "Name", td: "font-semibold text-gray-900" },
                { label: "Complaint", td: "text-gray-900" },
                { label: "Visit Date", td: "text-gray-600" },
            ],
        },
        {
            key: "cases",
            label: "Health Report",
            title: "Health Reports",
            icon: ClipboardList as IconType,
            empty: "No archived case reports.",
            showActions: canEditRecords,
            items: caseItems,
            columns: [
                { label: "ID Number", td: "font-medium text-gray-900" },
                { label: "Name", td: "font-semibold text-gray-900" },
                { label: "Complaint", td: "text-gray-900" },
                { label: "Date", td: "text-gray-600" },
            ],
        },
        {
            key: "dental",
            label: "Dental Report",
            title: "Dental Reports",
            icon: ToothIcon as IconType,
            empty: "No archived dental records.",
            showActions: canEditDental,
            items: dentalItems,
            columns: [
                { label: "ID Number", td: "font-medium text-gray-900" },
                { label: "Name", td: "font-semibold text-gray-900" },
                { label: "Procedure", td: "text-gray-900" },
                { label: "Visit Date", td: "text-gray-600" },
            ],
        },
        {
            key: "slips",
            label: "Referral Slips",
            title: "Referral Slips",
            icon: FileText as IconType,
            empty: "No archived referral slips.",
            showActions: canEditSlips,
            items: slipItems,
            columns: [
                { label: "Student Number", nowrap: true, td: "font-medium text-gray-900" },
                { label: "Name", td: "font-semibold text-gray-900" },
                { label: "Teacher", td: "text-gray-600" },
                { label: "Reason", td: "text-gray-900" },
                { label: "Slip Date", nowrap: true, td: "whitespace-nowrap text-gray-600" },
            ],
        },
        {
            key: "visitors",
            label: "Visitors",
            title: "Visitor Recording",
            icon: DoorOpen as IconType,
            empty: "No archived visitors.",
            showActions: canEditVisitors,
            items: visitorItems,
            columns: [
                { label: "Name", td: "font-semibold text-gray-900" },
                { label: "Relation", td: "text-gray-600" },
                { label: "Purpose", td: "text-gray-900" },
                { label: "Visit Date", nowrap: true, td: "whitespace-nowrap text-gray-600" },
                { label: "Time", nowrap: true, td: "whitespace-nowrap text-gray-600" },
            ],
        },
        {
            key: "certificates",
            label: "Medical Certificates",
            title: "Medical Certificate",
            icon: FileText as IconType,
            empty: "No archived medical certificates.",
            showActions: canEditCerts,
            items: [...certificateItems, ...employeeCertificateItems],
            columns: [
                { label: "ID Number", nowrap: true, td: "font-medium text-gray-900" },
                { label: "Name", td: "font-semibold text-gray-900" },
                { label: "File", td: "text-gray-900" },
                { label: "Archived On", nowrap: true, td: "whitespace-nowrap text-gray-600" },
            ],
        },
        {
            key: "staff",
            label: "Clinic Staff",
            title: "Clinic Staff",
            icon: UserCog as IconType,
            empty: "No archived clinic staff.",
            showActions: canEditStaff,
            items: staffItems,
            columns: [
                { label: "Name", td: "font-semibold text-gray-900" },
                { label: "Role", td: "text-gray-600" },
                { label: "Email", td: "text-gray-600" },
                { label: "License / PRC No.", nowrap: true, td: "whitespace-nowrap text-gray-600" },
                { label: "Archived On", nowrap: true, td: "whitespace-nowrap text-gray-600" },
            ],
        },
        {
            key: "student-forms",
            label: "Student Forms",
            title: "Student Health Forms",
            icon: ClipboardList as IconType,
            empty: "No archived student health forms.",
            showActions: canEditRecords,
            items: formItems(studentForms, "student health form", restoreStudentForm, deleteStudentForm, "student_form", canEditRecords),
            columns: formColumns,
        },
        {
            key: "employee-forms",
            label: "Employee Forms",
            title: "Employee Health Forms",
            icon: ClipboardList as IconType,
            empty: "No archived employee health forms.",
            showActions: canEditRecords,
            items: formItems(employeeForms, "employee health form", restoreEmployeeForm, deleteEmployeeForm, "employee_form", canEditRecords),
            columns: formColumns,
        },
        {
            key: "dental-forms",
            label: "Dental Forms",
            title: "Dental Health Forms",
            icon: ClipboardList as IconType,
            empty: "No archived dental health forms.",
            showActions: canEditDental,
            items: formItems(dentalForms, "dental health form", restoreDentalForm, deleteDentalForm, "dental_form", canEditDental),
            columns: formColumns,
        },
        {
            key: "declarations",
            label: "Health Declarations",
            title: "Health Declarations",
            icon: ClipboardList as IconType,
            empty: "No archived health declarations.",
            showActions: canEditRecords,
            items: formItems(declarationForms, "health declaration", restoreDeclarationForm, deleteDeclarationForm, "health_declaration", canEditRecords),
            columns: formColumns,
        },
    ];

    const activeType = type === "all" || sections.some((sec) => sec.key === type) ? type : "all";
    // Sa "All", ang may laman lang ang ipinapakita para hindi mahaba ang page.
    const visible =
        activeType === "all"
            ? sections.filter((sec) => sec.items.length > 0)
            : sections.filter((sec) => sec.key === activeType);

    function tabHref(key: string) {
        const params = new URLSearchParams();
        if (q) params.set("q", q);
        if (key !== "all") params.set("type", key);
        const qs = params.toString();
        return qs ? `${BASE}?${qs}` : BASE;
    }

    const tabs = [
        { key: "all", label: "All", icon: Layers as IconType, count: total },
        ...sections.map((sec) => ({ key: sec.key, label: sec.label, icon: sec.icon, count: sec.items.length })),
    ];

    return (
        <main className="min-w-0 space-y-6 p-4 pb-8 md:p-8">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                    <div className="min-w-0">
                        <h1 className="text-2xl font-bold text-[#10523f] md:text-3xl">Archive Records</h1>
                        <p className="text-sm text-gray-600">
                            Archived items are hidden from their main pages. Restore them or delete after the retention period.
                        </p>
                    </div>
                </div>
            </div>

            {notice === "deleted" && (
                <FlashMessage clearParam="notice">Record permanently deleted and logged.</FlashMessage>
            )}

            {/* Retention + total */}
            <div className="grid gap-4">
                <div className={`${card} flex items-center gap-4 p-5`}>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#eef6f2] text-[#15664f]">
                        <ShieldCheck className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                        <p className="font-semibold text-gray-900">Data retention policy: {RETENTION_YEARS} years</p>
                        <p className="text-sm text-gray-600">
                            Records can only be permanently deleted after the retention period. Until then, the Delete
                            button shows the date it becomes available.
                        </p>
                    </div>
                </div>
            </div>

            {/* Search */}
            <form method="get" className="flex flex-wrap items-center gap-2 md:gap-3">
                {activeType !== "all" && <input type="hidden" name="type" value={activeType} />}
                <div className="relative w-full md:max-w-md md:flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-600" />
                    <SearchInput
                        name="q"
                        defaultValue={q}
                        autoComplete="off"
                        placeholder="Search by ID number, last name, or first name..."
                        suppressHydrationWarning
                        className="h-11 w-full rounded-lg border border-gray-300 bg-white pl-9 pr-3 text-base text-gray-900 outline-none placeholder:text-sm focus:border-[#15664f] focus:ring-2 focus:ring-[#15664f]/20 md:text-sm"
                    />
                </div>
                <button
                    type="submit"
                    suppressHydrationWarning
                    className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#15664f] px-5 text-sm font-semibold text-white shadow-sm hover:bg-[#10523f] md:flex-none"
                >
                    <Search className="h-4 w-4" />
                    Search
                </button>
                {q && (
                    <Link
                        href={activeType === "all" ? BASE : `${BASE}?type=${activeType}`}
                        className="inline-flex h-11 items-center justify-center gap-1 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-600 hover:bg-gray-50"
                    >
                        <X className="h-4 w-4" />
                        Clear
                    </Link>
                )}
            </form>

            {/* Dropdown (kapareho ng Reports): All, Students, Employees, ..., may bilang */}
            <TabSelect
                label="Archive category"
                value={activeType}
                options={tabs.map((t) => {
                    const Icon = t.icon;
                    return { key: t.key, label: t.label, href: tabHref(t.key), count: t.count, icon: <Icon className="h-4 w-4" /> };
                })}
            />

            {q && (
                <p className="break-words text-sm text-gray-600">
                    {total} result{total === 1 ? "" : "s"} for &ldquo;{q}&rdquo;
                </p>
            )}

            {visible.length === 0 ? (
                <div className="flex flex-col items-center rounded-xl border-2 border-dashed border-[#cfe5d9] bg-white p-10 text-center md:p-16">
                    <Archive className="h-12 w-12 text-[#15664f]/30" />
                    <p className="mt-3 text-base font-semibold text-gray-800">
                        {q ? "No archived items match your search" : "The archive is empty"}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">
                        {q ? "Try a different ID number or name." : "Archived records will appear here."}
                    </p>
                </div>
            ) : (
                <div className="space-y-6">
                    {visible.map((sec) => (
                        <ArchiveSection
                            key={sec.key}
                            title={sec.title}
                            icon={sec.icon}
                            empty={sec.empty}
                            showActions={sec.showActions}
                            columns={sec.columns}
                            items={sec.items}
                        />
                    ))}
                </div>
            )}
        </main>
    );
}