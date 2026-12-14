import { prisma } from "@/lib/prisma";


export type EmployeeInfo = {
    employee_id: number;
    employee_number: string;
    last_name: string;
    first_name: string;
    middle_name: string | null;
    department: string | null;
    position: string | null;
    date_of_birth: Date | null;
    gender: string | null;
    contact_number: string | null;
    email: string | null;
    avatar: string | null;
};

export type EmployeeVisit = {
    record_id: number;
    visit_date: Date;
    complaint: string;
    action_taken: string | null;
    attending_staff: string | null;
    height_cm: number | null;
    weight_kg: number | null;
    heart_rate: number | null;
    blood_pressure: string | null;
    temperature: number | null;
    status: string | null;
};

export async function getEmployee(employeeId: number) {
    const rows = await prisma.$queryRaw<EmployeeInfo[]>`
    SELECT employee_id, employee_number, last_name, first_name, middle_name,
           department, position, date_of_birth, gender,
           contact_number, email, avatar
    FROM employees
    WHERE employee_id = ${employeeId}
    LIMIT 1
  `;
    return rows[0];
}

export async function getEmployeeVisits(employeeId: number) {
    return prisma.$queryRaw<EmployeeVisit[]>`
    SELECT h.record_id, h.visit_date, h.complaint, h.action_taken, h.attending_staff,
           h.height_cm, h.weight_kg, h.heart_rate, h.blood_pressure, h.temperature,
           -- Status ng Health Case Report na nagawa mula sa visit na ito
           (SELECT c.status FROM health_case_reports c
            WHERE c.employee_id = h.employee_id
              AND c.report_date = h.visit_date
              AND LOWER(TRIM(c.complaint)) = LOWER(TRIM(h.complaint))
              AND c.archived_at IS NULL
            ORDER BY c.case_id LIMIT 1) AS status
    FROM employee_health_records h
    WHERE h.employee_id = ${employeeId} AND h.archived_at IS NULL
    ORDER BY h.visit_date DESC, h.record_id DESC
  `;
}

export function formatDate(date: Date | null, month: "short" | "long" = "long") {
    if (!date) return "—";
    return new Date(date).toLocaleDateString("en-US", {
        month,
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
    });
}

export function show(value: number | string | null | undefined, unit = "") {
    return value === null || value === undefined || value === "" ? "—" : `${value}${unit}`;
}

export function initialsOf(first: string, last: string) {
    return `${first[0] ?? ""}${last[0] ?? ""}`.toUpperCase();
}
export type EmployeeDentalVisit = {
    dental_id: number;
    visit_date: Date;
    procedure_name: string;
    tooth: string | null;
    dentist_name: string | null;
    status: string;
    notes: string | null;
};

export async function getEmployeeDental(employeeId: number) {
    return prisma.$queryRaw<EmployeeDentalVisit[]>`
    SELECT dental_id, visit_date, procedure_name, tooth, dentist_name, status, notes
    FROM dental_records
    WHERE employee_id = ${employeeId} AND archived_at IS NULL
    ORDER BY visit_date DESC, dental_id DESC
  `;
}
export type EmployeeCertificate = { id: number; file_name: string; created_at: Date };

// Medical certificate na galing sa nurse (hindi clinic-issued), aktibo lang.
export async function getEmployeeCertificates(employeeId: number) {
    return prisma.$queryRaw<EmployeeCertificate[]>`
    SELECT id, file_name, created_at
    FROM employee_medical_certificates
    WHERE employee_id = ${employeeId} AND archived_at IS NULL AND (source IS NULL OR source <> 'clinic')
    ORDER BY created_at DESC, id DESC
  `;
}