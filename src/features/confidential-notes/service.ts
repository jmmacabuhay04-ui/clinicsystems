import { prisma } from "@/lib/prisma";
import { logAccess } from "@/lib/access-log";
import type { ConfidentialNote, HistoryRow } from "./types";

type Actor = { userId: number; role: string; name: string };

export type ConfidentialBundle = {
    active: ConfidentialNote[];
    archived: ConfidentialNote[];
    history: HistoryRow[];
};

// Pareho ang format sa server at client para walang hydration mismatch
const dateFmt = new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Manila",
});

const ACTION_LABELS: Record<string, string> = {
    create: "Added",
    update: "Edited",
    delete: "Archived",
};

function actionLabel(action: string, detail: string | null): string {
    if (detail && detail.includes("restored")) return "Restored";
    if (detail && detail.includes("permanently deleted")) return "Deleted";
    return ACTION_LABELS[action] ?? action;
}

/**
 * Lahat ng confidential disclosures ng isang student: active, archived, at history.
 * Tinatawag lang ito kapag admin ang nakatingin; naka-log ang pagbukas.
 */
export async function listConfidentialNotes(studentId: number, actor: Actor): Promise<ConfidentialBundle> {
    const activeRows = await prisma.$queryRaw<
        { id: number; note: string; created_at: Date; updated_at: Date; author: string | null }[]
    >`
        SELECT n.id, n.note, n.created_at, n.updated_at,
               COALESCE(u.full_name, u.username) AS author
        FROM student_confidential_notes n
        LEFT JOIN users u ON u.user_id = n.created_by
        WHERE n.student_id = ${studentId} AND n.archived_at IS NULL
        ORDER BY n.created_at DESC, n.id DESC
    `;

    const archivedRows = await prisma.$queryRaw<
        {
            id: number;
            note: string;
            created_at: Date;
            archived_at: Date;
            author: string | null;
            archiver: string | null;
        }[]
    >`
        SELECT n.id, n.note, n.created_at, n.archived_at,
               COALESCE(u.full_name, u.username) AS author,
               COALESCE(a.full_name, a.username) AS archiver
        FROM student_confidential_notes n
        LEFT JOIN users u ON u.user_id = n.created_by
        LEFT JOIN users a ON a.user_id = n.archived_by
        WHERE n.student_id = ${studentId} AND n.archived_at IS NOT NULL
        ORDER BY n.archived_at DESC, n.id DESC
    `;

    // Access log lang ng disclosures; hindi kasama ang "view" para hindi mapuno ang History
    const historyRows = await prisma.$queryRaw<
        { id: number; action: string; actor_name: string | null; detail: string | null; created_at: Date }[]
    >`
        SELECT l.id, l.action, l.actor_name, l.detail,
               (l.created_at AT TIME ZONE current_setting('TimeZone')) AS created_at
        FROM record_access_logs l
        WHERE l.record_type = 'student_health_record'
          AND l.record_id = ${studentId}
          AND l.action <> 'view'
          AND l.detail LIKE 'confidential%'
        ORDER BY l.created_at DESC, l.id DESC
        LIMIT 200
    `;

    await logAccess(actor, "student_health_record", studentId, "view", "confidential disclosures viewed");

    return {
        active: activeRows.map((r) => {
            const edited = new Date(r.updated_at).getTime() > new Date(r.created_at).getTime() + 1000;
            return {
                id: r.id,
                note: r.note,
                author: r.author ?? "Unknown",
                created_label: dateFmt.format(new Date(r.created_at)),
                edited_label: edited ? dateFmt.format(new Date(r.updated_at)) : null,
                archived_by: null,
                archived_label: null,
            };
        }),
        archived: archivedRows.map((r) => ({
            id: r.id,
            note: r.note,
            author: r.author ?? "Unknown",
            created_label: dateFmt.format(new Date(r.created_at)),
            edited_label: null,
            archived_by: r.archiver ?? "Unknown",
            archived_label: dateFmt.format(new Date(r.archived_at)),
        })),
        history: historyRows.map((r) => ({
            id: r.id,
            date_label: dateFmt.format(new Date(r.created_at)),
            action_label: actionLabel(r.action, r.detail),
            actor: r.actor_name ?? "Unknown",
            detail: r.detail ?? "",
        })),
    };
}