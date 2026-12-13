import { prisma } from "@/lib/prisma";

export type StudentInfo = {
    student_id: number;
    student_number: string;
    last_name: string;
    first_name: string;
    middle_name: string | null;
    grade_level: string | null;
    program: string | null;
    date_of_birth: Date | null;
    gender: string | null;
    contact_number: string | null;
    email: string | null;
    avatar: string | null;
};

export type VisitRecord = {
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


export async function getStudent(studentId: number) {
    const rows = await prisma.$queryRaw<StudentInfo[]>`
    SELECT student_id, student_number, last_name, first_name, middle_name,
           grade_level, program, date_of_birth, gender,
           contact_number, email, avatar
    FROM students
    WHERE student_id = ${studentId} AND archived_at IS NULL
    LIMIT 1
  `;
    return rows[0];
}

export async function getVisits(studentId: number) {
    return prisma.$queryRaw<VisitRecord[]>`
    SELECT h.record_id, h.visit_date, h.complaint, h.action_taken, h.attending_staff,
           h.height_cm, h.weight_kg, h.heart_rate, h.blood_pressure, h.temperature,
           -- Status ng Health Case Report na nagawa mula sa visit na ito
           (SELECT c.status FROM health_case_reports c
            WHERE c.student_id = h.student_id
              AND c.report_date = h.visit_date
              AND LOWER(TRIM(c.complaint)) = LOWER(TRIM(h.complaint))
              AND c.archived_at IS NULL
            ORDER BY c.case_id LIMIT 1) AS status
    FROM health_records h
    WHERE h.student_id = ${studentId} AND h.archived_at IS NULL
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
export type DentalVisit = {
    dental_id: number;
    visit_date: Date;
    procedure_name: string;
    tooth: string | null;
    dentist_name: string | null;
    status: string;
    notes: string | null;
};

export async function getStudentDental(studentId: number) {
    return prisma.$queryRaw<DentalVisit[]>`
    SELECT dental_id, visit_date, procedure_name, tooth, dentist_name, status, notes
    FROM dental_records
    WHERE student_id = ${studentId} AND archived_at IS NULL
    ORDER BY visit_date DESC, dental_id DESC
  `;
}

export type CertificateFile = { id: number; file_name: string; created_at: Date };

// Medical certificate na in-upload ng nurse (hindi kasama ang clinic-issued).
export async function getStudentCertificates(studentId: number) {
    return prisma.$queryRaw<CertificateFile[]>`
    SELECT id, file_name, created_at
    FROM student_medical_certificates
    WHERE student_id = ${studentId} AND archived_at IS NULL AND (source IS NULL OR source <> 'clinic')
    ORDER BY created_at DESC, id DESC
  `;
}