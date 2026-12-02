"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/session";
import { logAccess } from "@/lib/access-log";
import { CONFIDENTIAL_NOTE_MAX } from "./types";

const STUDENT_RECORDS_PATH = "/dashboard/student-health-records";

// Admin lang. Kahit sino pang role ang tumawag, hindi papayagan.
async function adminActor() {
    const session = await getSession();
    if (!session || session.role !== "admin") throw new Error("Forbidden");
    return { userId: Number(session.userId), role: session.role, name: String(session.username ?? "") };
}

// Kinukumpirma ang password ng admin bago buksan ang confidential disclosures.
export async function verifyAdminPassword(password: string): Promise<{ ok: boolean; error?: string }> {
    const session = await getSession();
    if (!session || session.role !== "admin") return { ok: false, error: "Forbidden" };
    if (!password) return { ok: false, error: "Password is required." };

    const rows = await prisma.$queryRaw<{ password: string }[]>`
        SELECT password FROM users WHERE user_id = ${Number(session.userId)} LIMIT 1
    `;
    const hash = rows[0]?.password;
    if (!hash) return { ok: false, error: "Account not found." };

    const match = await bcrypt.compare(password, hash);
    if (!match) return { ok: false, error: "Incorrect password." };
    return { ok: true };
}

function readNote(formData: FormData): string {
    const note = String(formData.get("note") ?? "").trim();
    if (!note) throw new Error("Disclosure is required.");
    if (note.length > CONFIDENTIAL_NOTE_MAX) {
        throw new Error(`Disclosure must be ${CONFIDENTIAL_NOTE_MAX} characters or fewer.`);
    }
    return note;
}

function refresh() {
    revalidatePath(STUDENT_RECORDS_PATH, "page");
}

export async function createConfidentialNote(studentId: number, formData: FormData): Promise<void> {
    const actor = await adminActor();
    const note = readNote(formData);

    await prisma.$executeRaw`
        INSERT INTO student_confidential_notes (student_id, note, created_by)
        VALUES (${studentId}, ${note}, ${actor.userId})
    `;

    await logAccess(actor, "student_health_record", studentId, "create", "confidential disclosure added");
    refresh();
}

export async function updateConfidentialNote(studentId: number, noteId: number, formData: FormData): Promise<void> {
    const actor = await adminActor();
    const note = readNote(formData);

    await prisma.$executeRaw`
        UPDATE student_confidential_notes
        SET note = ${note}, updated_at = NOW()
        WHERE id = ${noteId} AND student_id = ${studentId} AND archived_at IS NULL
    `;

    await logAccess(actor, "student_health_record", studentId, "update", `confidential disclosure #${noteId} edited`);
    refresh();
}

// Hindi binubura nang tuluyan: inilalagay sa Archived.
export async function deleteConfidentialNote(studentId: number, noteId: number): Promise<void> {
    const actor = await adminActor();

    await prisma.$executeRaw`
        UPDATE student_confidential_notes
        SET archived_at = NOW(), archived_by = ${actor.userId}
        WHERE id = ${noteId} AND student_id = ${studentId} AND archived_at IS NULL
    `;

    await logAccess(actor, "student_health_record", studentId, "delete", `confidential disclosure #${noteId} archived`);
    refresh();
}

export async function restoreConfidentialNote(studentId: number, noteId: number): Promise<void> {
    const actor = await adminActor();

    await prisma.$executeRaw`
        UPDATE student_confidential_notes
        SET archived_at = NULL, archived_by = NULL
        WHERE id = ${noteId} AND student_id = ${studentId} AND archived_at IS NOT NULL
    `;

    await logAccess(actor, "student_health_record", studentId, "update", `confidential disclosure #${noteId} restored`);
    refresh();
}

// Tuluyang binubura, pero ARCHIVED lang ang puwedeng burahin.
// Nananatili ang log sa History (may detalyeng "permanently deleted").
export async function permanentlyDeleteConfidentialNote(studentId: number, noteId: number): Promise<void> {
    const actor = await adminActor();

    await prisma.$executeRaw`
        DELETE FROM student_confidential_notes
        WHERE id = ${noteId} AND student_id = ${studentId} AND archived_at IS NOT NULL
    `;

    await logAccess(
        actor,
        "student_health_record",
        studentId,
        "delete",
        `confidential disclosure #${noteId} permanently deleted`,
    );
    refresh();
}