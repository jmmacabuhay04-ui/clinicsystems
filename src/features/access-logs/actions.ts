"use server";

import { getSession } from "@/lib/auth/session";
import { logAccess, type RecordType } from "@/lib/access-log";

// Tinatawag ng Print button bago mag-print, para malog ang "Printed"
export async function logPrintAccess(recordType: RecordType, recordId: number, detail: string) {
    const session = await getSession();
    if (!session) return;
    await logAccess(
        { userId: Number(session.userId), role: session.role, name: String(session.username ?? "") },
        recordType,
        recordId,
        "print",
        detail,
    );
}